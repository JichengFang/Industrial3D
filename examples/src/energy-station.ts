import {
  buildModel,
  createModelRegistry,
  createScene,
  defineParameters,
  resolveParameters,
  type ModelGenerator,
} from '@industrial3d/core'
import photovoltaic from '../scenes/photovoltaic-station.json' with { type: 'json' }
import storage from '../scenes/storage-station.json' with { type: 'json' }
import charging from '../scenes/charging-station.json' with { type: 'json' }

const scenes = { photovoltaic, storage, charging }
const parameters = defineParameters({
  site: {
    kind: 'select',
    label: 'Station type',
    description: 'Load an original photovoltaic, storage or charging station scene.',
    group: 'Site',
    default: 'photovoltaic',
    options: ['photovoltaic', 'storage', 'charging'],
  },
})

/** Load one of the energy station examples through the public scene API for Model Lab. */
export function createEnergyStation(input?: unknown, id?: string) {
  const options = resolveParameters(parameters, input)
  return buildModel('energy-station', id, options, (root, resources) => {
    const station = resources.own(createScene(scenes[options.site], createModelRegistry()))
    root.add(station.object3D)
    return {}
  })
}

export const energyStationGenerator: ModelGenerator = {
  type: 'energy-station',
  parameters,
  create: createEnergyStation,
}
