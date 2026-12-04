import { Box3, Group, MathUtils, Matrix4, Vector3, type Quaternion } from 'three'
import { issueId, parseModelConfig, type ModelRegistry } from './model.js'
import { isRecord, ModelConfigError } from './parameters.js'
import { ModelResources } from './resources.js'
import { getSolarRoofHeight } from './roof.js'
import type { Model } from './types.js'

export type SceneVector = readonly [x: number, y: number, z: number]

/** Translation in meters, XYZ rotation in degrees and positive scale factors. */
export interface SceneTransform {
  readonly position?: SceneVector
  readonly rotation?: SceneVector
  readonly scale?: SceneVector
}

/** Align two model-local anchors. Position is an offset from the target anchor. */
export interface SceneAnchorMount {
  readonly type: 'anchor'
  readonly parentId: string
  readonly targetAnchor: string
  readonly sourceAnchor?: string
}

/** Mount a solar array to a flat factory roof, with clearance from each deck edge. */
export interface SceneRoofMount {
  readonly type: 'solar-roof'
  readonly parentId: string
  readonly margin?: number
}

export type SceneMount = SceneAnchorMount | SceneRoofMount

export interface SceneModelConfig {
  readonly model: Model['config']
  readonly transform?: SceneTransform
  readonly mount?: SceneMount
}

export interface SceneConfig {
  readonly version: 1
  readonly id: string
  readonly models: readonly SceneModelConfig[]
}

export interface IndustrialScene {
  readonly object3D: Group
  readonly config: SceneConfig
  readonly bounds: Box3
  /** Find a live model by its scene-local ID. */
  getModel(id: string): Model | undefined
  /** Capture the current model transforms and mount offsets as portable scene configuration. */
  captureConfig(): SceneConfig
  /** Detach the scene and release its models. Safe to call twice. */
  dispose(): void
}

function checkFields(value: Record<string, unknown>, allowed: readonly string[], path = '') {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) throw new ModelConfigError(path + key, 'Unknown field')
  }
}

function readVector(value: unknown, path: string, positive: boolean): SceneVector {
  if (!Array.isArray(value) || value.length !== 3)
    throw new ModelConfigError(path, 'Expected a three-component vector')
  const [x, y, z]: unknown[] = value
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    typeof z !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(z)
  ) {
    throw new ModelConfigError(path, 'Expected three finite numbers')
  }
  if (positive && (x <= 0 || y <= 0 || z <= 0))
    throw new ModelConfigError(path, 'Scale factors must be positive')
  return Object.freeze([x, y, z] as const)
}

function readTransform(value: unknown, path: string): SceneTransform {
  if (!isRecord(value)) throw new ModelConfigError(path, 'Expected a transform object')
  checkFields(value, ['position', 'rotation', 'scale'], path + '.')
  const transform: { position?: SceneVector; rotation?: SceneVector; scale?: SceneVector } = {}
  for (const key of ['position', 'rotation', 'scale'] as const) {
    if (Object.hasOwn(value, key))
      transform[key] = readVector(value[key], path + '.' + key, key === 'scale')
  }
  return Object.freeze(transform)
}

function readMountName(value: unknown, path: string): string {
  if (typeof value !== 'string' || !value.trim())
    throw new ModelConfigError(path, 'Expected a nonempty name')
  return value
}

function readMount(value: unknown, path: string, transform?: SceneTransform): SceneMount {
  const field = path + '.mount'
  if (!isRecord(value)) throw new ModelConfigError(field, 'Expected a mount object')
  const parentId = readMountName(value.parentId, field + '.parentId')
  switch (value.type) {
    case 'anchor':
      checkFields(value, ['type', 'parentId', 'targetAnchor', 'sourceAnchor'], field + '.')
      return Object.freeze({
        type: value.type,
        parentId,
        targetAnchor: readMountName(value.targetAnchor, field + '.targetAnchor'),
        ...(Object.hasOwn(value, 'sourceAnchor') && {
          sourceAnchor: readMountName(value.sourceAnchor, field + '.sourceAnchor'),
        }),
      })
    case 'solar-roof': {
      checkFields(value, ['type', 'parentId', 'margin'], field + '.')
      const { margin } = value
      if (
        Object.hasOwn(value, 'margin') &&
        (typeof margin !== 'number' || !Number.isFinite(margin) || margin < 0)
      )
        throw new ModelConfigError(field + '.margin', 'Expected a finite nonnegative clearance')
      if (transform?.position && transform.position[1] !== 0)
        throw new ModelConfigError(path + '.transform.position', 'Roof offsets must lie in XZ')
      if (transform?.rotation?.some((angle) => angle !== 0))
        throw new ModelConfigError(path + '.transform.rotation', 'Roof mounting fixes rotation')
      if (transform?.scale?.some((factor) => factor !== 1))
        throw new ModelConfigError(path + '.transform.scale', 'Roof mounting fixes scale')
      return Object.freeze({
        type: value.type,
        parentId,
        ...(typeof margin === 'number' && { margin }),
      })
    }
    default:
      throw new ModelConfigError(field + '.type', 'Expected anchor or solar-roof')
  }
}

function checkMounts(models: readonly SceneModelConfig[], ids: ReadonlyMap<string, number>) {
  const visited = new Map<number, number>()
  for (let start = 0; start < models.length; start++) {
    let index = start
    while (true) {
      const { model, mount } = models[index]
      if (!mount) break
      const path = 'models[' + index + '].mount'
      const traversal = visited.get(index)
      if (traversal === start)
        throw new ModelConfigError(path + '.parentId', 'Mounts must not form a cycle')
      if (traversal !== undefined) break
      visited.set(index, start)
      const parentIndex = ids.get(mount.parentId)
      if (parentIndex === undefined)
        throw new ModelConfigError(path + '.parentId', 'Unknown model: ' + mount.parentId)
      if (
        mount.type === 'solar-roof' &&
        (model.type !== 'solar-array' || models[parentIndex].model.type !== 'factory')
      )
        throw new ModelConfigError(path, 'Solar roof mounting requires a solar array and factory')
      index = parentIndex
    }
  }
}

function modelAt<T>(path: string, load: () => T): T {
  try {
    return load()
  } catch (error) {
    if (error instanceof ModelConfigError) {
      throw new ModelConfigError(
        path + '.' + error.field,
        error.message.slice(error.field.length + 2),
      )
    }
    throw error
  }
}

/** Validate the scene envelope, nested model config shapes and mount graph. */
export function parseSceneConfig(source: unknown): SceneConfig {
  let input = source
  if (typeof source === 'string') {
    try {
      input = JSON.parse(source) as unknown
    } catch {
      throw new ModelConfigError('configuration', 'Invalid JSON')
    }
  }
  if (!isRecord(input)) throw new ModelConfigError('configuration', 'Expected a scene object')
  checkFields(input, ['version', 'id', 'models'])
  if (input.version !== 1)
    throw new ModelConfigError('version', 'Supported scene configuration version is 1')
  if (typeof input.id !== 'string') throw new ModelConfigError('id', 'Expected a scene ID')
  const id = issueId('scene', input.id)
  if (!Array.isArray(input.models)) throw new ModelConfigError('models', 'Expected an array')
  const ids = new Map<string, number>()
  const models = Array.from(input.models, (entry: unknown, index): SceneModelConfig => {
    const path = 'models[' + index + ']'
    if (!isRecord(entry)) throw new ModelConfigError(path, 'Expected a model entry')
    checkFields(entry, ['model', 'transform', 'mount'], path + '.')
    if (!isRecord(entry.model))
      throw new ModelConfigError(path + '.model', 'Expected a model config object')
    const model = modelAt(path + '.model', () => parseModelConfig(entry.model))
    if (ids.has(model.id))
      throw new ModelConfigError(path + '.model.id', 'Duplicate model ID: ' + model.id)
    ids.set(model.id, index)
    const transform = Object.hasOwn(entry, 'transform')
      ? readTransform(entry.transform, path + '.transform')
      : undefined
    return Object.freeze({
      model: Object.freeze({ ...model, parameters: Object.freeze(model.parameters) }),
      ...(transform && { transform }),
      ...(Object.hasOwn(entry, 'mount') && { mount: readMount(entry.mount, path, transform) }),
    })
  })
  checkMounts(models, ids)
  return Object.freeze({ version: 1, id, models: Object.freeze(models) })
}

function readAnchor(model: Model, name: string, path: string): Vector3 {
  const anchor = Object.hasOwn(model.anchors, name) ? model.anchors[name] : undefined
  if (!anchor || ![anchor.x, anchor.y, anchor.z].every(Number.isFinite))
    throw new ModelConfigError(path, 'Expected a finite anchor on ' + model.config.id + ': ' + name)
  return anchor
}

function anchorOffset(model: Model, mount: SceneAnchorMount, parent: Model, path: string): Vector3 {
  const target = readAnchor(parent, mount.targetAnchor, path + '.mount.targetAnchor')
  const source = readAnchor(model, mount.sourceAnchor ?? 'ground', path + '.mount.sourceAnchor')
  const { scale, quaternion } = model.object3D
  return target.clone().sub(source.clone().multiply(scale).applyQuaternion(quaternion))
}

function roofHeight(model: Model, mount: SceneRoofMount, parent: Model, path: string): number {
  const { x, z } = model.object3D.position
  return getSolarRoofHeight(parent, model, { x, z, margin: mount.margin }, path + '.mount')
}

function placeModel(
  model: Model,
  entry: SceneModelConfig,
  parent: Model | undefined,
  path: string,
) {
  const { mount, transform } = entry
  const { position, rotation, scale } = model.object3D
  const [rx, ry, rz] = transform?.rotation ?? [0, 0, 0]
  position.set(...(transform?.position ?? [0, 0, 0]))
  rotation.set(MathUtils.degToRad(rx), MathUtils.degToRad(ry), MathUtils.degToRad(rz), 'XYZ')
  scale.set(...(transform?.scale ?? [1, 1, 1]))
  if (mount?.type === 'solar-roof' && parent) {
    position.y = roofHeight(model, mount, parent, path)
  }
  if (mount?.type === 'anchor' && parent) {
    position.add(anchorOffset(model, mount, parent, path))
    if (![...position].every(Number.isFinite))
      throw new ModelConfigError(path + '.mount', 'Mounted position must be finite')
  }
}

function rotationDegrees(quaternion: Quaternion): SceneVector {
  const [m11, , , , m12, m22, m32, , m13, m23, m33] = new Matrix4().makeRotationFromQuaternion(
    quaternion,
  ).elements
  // Keep X and Z independent until the XYZ axes actually coincide.
  const cosY = Math.hypot(m11, m12)
  const singular = cosY <= 1e-12
  return [
    MathUtils.radToDeg(singular ? Math.atan2(m32, m22) : Math.atan2(-m23, m33)),
    MathUtils.radToDeg(Math.atan2(m13, cosY)),
    singular ? 0 : MathUtils.radToDeg(Math.atan2(-m12, m11)),
  ]
}

function captureTransform(
  model: Model,
  mount: SceneMount | undefined,
  parent: Model | undefined,
  root: Group,
  path: string,
): SceneTransform {
  const object = model.object3D
  if (object.parent !== (parent?.object3D ?? root))
    throw new ModelConfigError(path, 'The model hierarchy changed')
  if (!object.matrixAutoUpdate)
    throw new ModelConfigError(
      path + '.transform',
      'Expected a position, rotation and scale transform',
    )
  const { position, scale, quaternion } = object
  const rotationLength = quaternion.lengthSq()
  if (!Number.isFinite(rotationLength) || Math.abs(rotationLength - 1) > 1e-9)
    throw new ModelConfigError(path + '.transform.rotation', 'Expected a finite, unit quaternion')
  const savedPosition = position.clone()
  let rotation = rotationDegrees(quaternion)

  if (mount?.type === 'anchor' && parent) {
    savedPosition.sub(anchorOffset(model, mount, parent, path))
  }
  if (mount?.type === 'solar-roof' && parent) {
    const height = roofHeight(model, mount, parent, path)
    if (Math.abs(position.y - height) > 1e-9 || !Number.isFinite(position.y))
      throw new ModelConfigError(
        path + '.transform.position',
        'The array must remain on the roof deck',
      )
    savedPosition.y = 0
    if (Math.hypot(quaternion.x, quaternion.y, quaternion.z) <= 1e-12) rotation = [0, 0, 0]
  }

  return { position: savedPosition.toArray(), rotation, scale: scale.toArray() }
}

/** Build a scene using the registry and take ownership of the generated models. */
export function createScene(source: unknown, registry: ModelRegistry): IndustrialScene {
  const config = parseSceneConfig(source)
  const object3D = new Group()
  object3D.name = config.id
  const resources = new ModelResources()
  const models = new Map<string, Model>()
  const bounds = new Box3()

  try {
    const generated = config.models.map((entry, index) => {
      const path = 'models[' + index + ']'
      const model = resources.own(modelAt(path + '.model', () => registry.create(entry.model)))
      if (model.config.id !== entry.model.id || model.config.type !== entry.model.type)
        throw new ModelConfigError(
          path + '.model',
          'The generator returned a different model ID or type',
        )
      models.set(model.config.id, model)
      return model
    })
    const resolved = config.models.map((entry, index) => {
      const model = generated[index]
      const path = 'models[' + index + ']'
      const parent = entry.mount ? models.get(entry.mount.parentId) : undefined
      placeModel(model, entry, parent, path)
      const group = parent?.object3D ?? object3D
      group.add(model.object3D)
      return Object.freeze({
        ...entry,
        model: Object.freeze({
          ...model.config,
          parameters: Object.freeze({ ...model.config.parameters }),
        }),
      })
    })
    object3D.updateMatrixWorld(true)
    bounds.setFromObject(object3D)
    if (!bounds.isEmpty() && ![...bounds.min, ...bounds.max].every(Number.isFinite))
      throw new ModelConfigError('models', 'Scene bounds must be finite')
    const initialConfig = Object.freeze({ ...config, models: Object.freeze(resolved) })
    let disposed = false
    return {
      object3D,
      bounds,
      config: initialConfig,
      getModel: (id) => models.get(id),
      captureConfig() {
        if (disposed) throw new ModelConfigError('configuration', 'The scene has been disposed')
        return parseSceneConfig({
          ...initialConfig,
          models: resolved.map((entry, index) => {
            const model = models.get(entry.model.id)!
            const parent = entry.mount ? models.get(entry.mount.parentId) : undefined
            const path = 'models[' + index + ']'
            return {
              ...entry,
              transform: captureTransform(model, entry.mount, parent, object3D, path),
            }
          }),
        })
      },
      dispose() {
        disposed = true
        object3D.removeFromParent()
        resources.dispose()
        models.clear()
      },
    }
  } catch (error) {
    resources.dispose()
    throw error
  }
}
