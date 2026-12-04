import { Box3, Group, MathUtils } from 'three'
import { issueId, parseModelConfig, type ModelRegistry } from './model.js'
import { isRecord, ModelConfigError } from './parameters.js'
import { ModelResources } from './resources.js'
import type { Model } from './types.js'

export type SceneVector = readonly [x: number, y: number, z: number]

/** Scene-local translation in meters, XYZ rotation in degrees and positive scale factors. */
export interface SceneTransform {
  readonly position?: SceneVector
  readonly rotation?: SceneVector
  readonly scale?: SceneVector
}

export interface SceneModelConfig {
  readonly model: Model['config']
  readonly transform?: SceneTransform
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

/** Validate a scene envelope and its nested model config shapes. */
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
  const ids = new Set<string>()
  const models = Array.from(input.models, (entry: unknown, index): SceneModelConfig => {
    const path = 'models[' + index + ']'
    if (!isRecord(entry)) throw new ModelConfigError(path, 'Expected a model entry')
    checkFields(entry, ['model', 'transform'], path + '.')
    if (!isRecord(entry.model))
      throw new ModelConfigError(path + '.model', 'Expected a model config object')
    const model = modelAt(path + '.model', () => parseModelConfig(entry.model))
    if (ids.has(model.id))
      throw new ModelConfigError(path + '.model.id', 'Duplicate model ID: ' + model.id)
    ids.add(model.id)
    return Object.freeze({
      model: Object.freeze({ ...model, parameters: Object.freeze(model.parameters) }),
      ...(Object.hasOwn(entry, 'transform') && {
        transform: readTransform(entry.transform, path + '.transform'),
      }),
    })
  })
  return Object.freeze({ version: 1, id, models: Object.freeze(models) })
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
    const resolved = config.models.map((entry, index) => {
      const path = 'models[' + index + ']'
      const model = resources.own(modelAt(path + '.model', () => registry.create(entry.model)))
      if (model.config.id !== entry.model.id || model.config.type !== entry.model.type)
        throw new ModelConfigError(
          path + '.model',
          'The generator returned a different model ID or type',
        )
      const [rx, ry, rz] = entry.transform?.rotation ?? [0, 0, 0]
      model.object3D.position.set(...(entry.transform?.position ?? [0, 0, 0]))
      model.object3D.rotation.set(
        MathUtils.degToRad(rx),
        MathUtils.degToRad(ry),
        MathUtils.degToRad(rz),
        'XYZ',
      )
      model.object3D.scale.set(...(entry.transform?.scale ?? [1, 1, 1]))
      object3D.add(model.object3D)
      models.set(model.config.id, model)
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
    return {
      object3D,
      bounds,
      config: Object.freeze({ ...config, models: Object.freeze(resolved) }),
      getModel: (id) => models.get(id),
      dispose() {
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
