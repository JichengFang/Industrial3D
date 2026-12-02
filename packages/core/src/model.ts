import { Box3, Group, Vector3 } from 'three'
import { isRecord, ModelConfigError, resolveParameters } from './parameters.js'
import { ModelResources } from './resources.js'
import type { Model, ModelConfig, ParameterSchema, ParameterValues } from './types.js'

let nextId = 0
const validName = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/

/** Bind semantic metadata and compute model-local bounds before caller transforms are applied. */
export function finalizeModel<P extends ParameterValues>(
  object3D: Group,
  config: ModelConfig<P>,
  resources: ModelResources,
  anchors: Record<string, Vector3>,
): Model<P> {
  const frozenConfig = Object.freeze({
    ...config,
    parameters: Object.freeze({ ...config.parameters }),
  })
  object3D.name = config.id
  object3D.userData.modelId = config.id
  object3D.userData.modelType = config.type
  const bounds = new Box3().setFromObject(object3D, true)
  return {
    object3D,
    config: frozenConfig,
    bounds,
    anchors: Object.freeze({ ground: new Vector3(), ...anchors }),
    dispose() {
      object3D.removeFromParent()
      resources.dispose()
    },
  }
}

export function issueId(type: string, id?: string): string {
  if (id === undefined) return type + '-' + ++nextId
  if (typeof id !== 'string' || !validName.test(id)) {
    throw new ModelConfigError(
      'id',
      'Expected 1–128 letters, digits, dots, dashes or underscores, starting with a letter or digit',
    )
  }
  return id
}

/** Parse the versioned config envelope before the registered generator validates its parameters. */
export function parseModelConfig(source: unknown): ModelConfig {
  let input: unknown = source
  if (typeof source === 'string') {
    try {
      input = JSON.parse(source) as unknown
    } catch {
      throw new ModelConfigError('configuration', 'Invalid JSON')
    }
  }
  if (!isRecord(input)) throw new ModelConfigError('configuration', 'Expected an object')
  if (input.version !== 1)
    throw new ModelConfigError('version', 'Supported configuration version is 1')
  if (typeof input.type !== 'string' || !validName.test(input.type))
    throw new ModelConfigError('type', 'Invalid model type')
  if (typeof input.id !== 'string') throw new ModelConfigError('id', 'Expected a model ID')
  if (!isRecord(input.parameters)) throw new ModelConfigError('parameters', 'Expected an object')
  for (const [key, value] of Object.entries(input.parameters)) {
    if (
      typeof value !== 'string' &&
      typeof value !== 'boolean' &&
      !(typeof value === 'number' && Number.isFinite(value))
    ) {
      throw new ModelConfigError(key, 'Expected a JSON string, number or boolean')
    }
  }
  return {
    version: 1,
    type: input.type,
    id: issueId(input.type, input.id),
    parameters: Object.fromEntries(Object.entries(input.parameters)) as ParameterValues,
  }
}

/** A synchronous procedural model factory. Register it by its portable type name. */
export interface ModelGenerator {
  readonly type: string
  readonly parameters: ParameterSchema
  create(parameters?: unknown, id?: string): Model
}

/** Register custom models without modifying the built-in catalog. */
export class ModelRegistry {
  private readonly generators = new Map<string, ModelGenerator>()

  constructor(generators: readonly ModelGenerator[] = []) {
    for (const generator of generators) this.register(generator)
  }

  register(generator: ModelGenerator): this {
    if (!validName.test(generator.type) || this.generators.has(generator.type)) {
      throw new ModelConfigError('type', 'Invalid or duplicate model type: ' + generator.type)
    }
    this.generators.set(generator.type, generator)
    return this
  }

  get(type: string): ModelGenerator | undefined {
    return this.generators.get(type)
  }

  create(source: unknown): Model {
    const config = parseModelConfig(source)
    const generator = this.get(config.type)
    if (!generator) throw new ModelConfigError('type', 'Unregistered model: ' + config.type)
    resolveParameters(generator.parameters, config.parameters)
    return generator.create(config.parameters, config.id)
  }
}

/** Build and finalize a model with automatic cleanup if generation fails. */
export function buildModel<P extends ParameterValues>(
  type: string,
  id: string | undefined,
  parameters: P,
  build: (root: Group, resources: ModelResources) => Record<string, Vector3>,
): Model<P> {
  const config: ModelConfig<P> = { version: 1, type, id: issueId(type, id), parameters }
  const resources = new ModelResources()
  const root = new Group()
  try {
    const anchors = build(root, resources)
    return finalizeModel(root, config, resources, anchors)
  } catch (error) {
    resources.dispose()
    throw error
  }
}
