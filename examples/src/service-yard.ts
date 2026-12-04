import {
  buildModel,
  createModelRegistry,
  createScene,
  defineParameters,
  resolveParameters,
  type ModelGenerator,
} from '@industrial3d/core'
import yardConfig from '../scenes/service-yard.json' with { type: 'json' }
import rooftopConfig from '../scenes/rooftop-workshop.json' with { type: 'json' }

const parameters = defineParameters({
  rooftopWorkshop: {
    kind: 'boolean',
    default: false,
    label: 'Rooftop workshop',
    description:
      'Load the workshop with a roof-mounted solar array and trees anchored to the road.',
    group: 'Site',
  },
})

/** Show the portable service-yard scene in Model Lab's model catalog. */
export function createServiceYard(input?: unknown, id?: string) {
  const options = resolveParameters(parameters, input)
  return buildModel('service-yard', id, options, (group, resources) => {
    const config = options.rooftopWorkshop ? rooftopConfig : yardConfig
    const yard = resources.own(createScene(config, createModelRegistry()))
    group.add(yard.object3D)
    return {}
  })
}

export const serviceYardGenerator: ModelGenerator = {
  type: 'service-yard',
  parameters,
  create: createServiceYard,
}
