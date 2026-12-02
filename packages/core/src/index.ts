import { ModelRegistry } from './model.js'
import { factoryParameters, generateFactory } from './models/factory.js'
import {
  generateSolarArray,
  generateSolarPanel,
  solarArrayParameters,
  solarPanelParameters,
} from './models/solar.js'

export type {
  Model,
  ModelConfig,
  OptionsOf,
  Parameter,
  ParameterSchema,
  ParameterValue,
  ParameterValues,
} from './types.js'
export { defineParameters, ModelConfigError, resolveParameters } from './parameters.js'
export { ModelRegistry, buildModel, parseModelConfig } from './model.js'
export type { ModelGenerator } from './model.js'
export { ModelResources } from './resources.js'
export { createFactory, factoryParameters } from './models/factory.js'
export type { FactoryModel, FactoryOptions, RoofDeck } from './models/factory.js'
export {
  createSolarArray,
  createSolarPanel,
  getSolarArrayFootprint,
  solarArrayParameters,
  solarPanelParameters,
} from './models/solar.js'
export type {
  PanelId,
  PanelPart,
  SolarArrayModel,
  SolarArrayOptions,
  SolarPanelOptions,
} from './models/solar.js'
export { mountSolarArray } from './roof.js'
export { createIndustrialMaterial, industrialFinishes } from './materials.js'
export type { IndustrialFinish } from './materials.js'

/** Create an independently extensible registry with all three built-in models. */
export function createModelRegistry(): ModelRegistry {
  return new ModelRegistry([
    { type: 'factory', parameters: factoryParameters, create: generateFactory },
    { type: 'solar-panel', parameters: solarPanelParameters, create: generateSolarPanel },
    { type: 'solar-array', parameters: solarArrayParameters, create: generateSolarArray },
  ])
}
