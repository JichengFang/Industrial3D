import {
  buildModel,
  createModelRegistry,
  createScene,
  defineParameters,
  resolveParameters,
  type ModelGenerator,
} from '@industrial3d/core'
import yardConfig from '../scenes/service-yard.json' with { type: 'json' }

const parameters = defineParameters({})

/** Show the portable service-yard scene in Model Lab's model catalog. */
export function createServiceYard(input?: unknown, id?: string) {
  const options = resolveParameters(parameters, input)
  return buildModel('service-yard', id, options, (group, resources) => {
    const yard = resources.own(createScene(yardConfig, createModelRegistry()))
    group.add(yard.object3D)
    return {}
  })
}

export const serviceYardGenerator: ModelGenerator = {
  type: 'service-yard',
  parameters,
  create: createServiceYard,
}
