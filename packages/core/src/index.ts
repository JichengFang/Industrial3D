import { ModelRegistry } from './model.js'
import { batteryContainerParameters, generateBatteryContainer } from './models/battery-container.js'
import {
  compactSubstationParameters,
  generateCompactSubstation,
} from './models/compact-substation.js'
import { dcChargerParameters, generateDcCharger } from './models/dc-charger.js'
import { factoryParameters, generateFactory } from './models/factory.js'
import { fenceParameters, generateFence } from './models/fence.js'
import { generateGuardhouse, guardhouseParameters } from './models/guardhouse.js'
import { generateOffice, officeParameters } from './models/office.js'
import { generateParkingCanopy, parkingCanopyParameters } from './models/parking-canopy.js'
import { generateRoad, roadParameters } from './models/road.js'
import { generateSolarCombiner, solarCombinerParameters } from './models/solar-combiner.js'
import { generateSolarInverter, solarInverterParameters } from './models/solar-inverter.js'
import { generateStorageConverter, storageConverterParameters } from './models/storage-converter.js'
import { generateTree, treeParameters } from './models/tree.js'
import { generateWarehouse, warehouseParameters } from './models/warehouse.js'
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
export { createScene, parseSceneConfig } from './scene.js'
export type {
  IndustrialScene,
  SceneAnchorMount,
  SceneConfig,
  SceneModelConfig,
  SceneMount,
  SceneRoofMount,
  SceneTransform,
  SceneVector,
} from './scene.js'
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
export { createSolarInverter, solarInverterParameters } from './models/solar-inverter.js'
export type { SolarInverterOptions } from './models/solar-inverter.js'
export { createSolarCombiner, solarCombinerParameters } from './models/solar-combiner.js'
export type { SolarCombinerOptions } from './models/solar-combiner.js'
export {
  createCompactSubstation,
  compactSubstationParameters,
} from './models/compact-substation.js'
export type { CompactSubstationOptions } from './models/compact-substation.js'
export { createBatteryContainer, batteryContainerParameters } from './models/battery-container.js'
export type { BatteryContainerOptions } from './models/battery-container.js'
export { createStorageConverter, storageConverterParameters } from './models/storage-converter.js'
export type { StorageConverterOptions } from './models/storage-converter.js'
export { createDcCharger, dcChargerParameters } from './models/dc-charger.js'
export type { DcChargerOptions } from './models/dc-charger.js'
export { createOffice, officeParameters } from './models/office.js'
export type { OfficeOptions } from './models/office.js'
export { createWarehouse, warehouseParameters } from './models/warehouse.js'
export type { WarehouseOptions } from './models/warehouse.js'
export { createGuardhouse, guardhouseParameters } from './models/guardhouse.js'
export type { GuardhouseOptions } from './models/guardhouse.js'
export { createParkingCanopy, parkingCanopyParameters } from './models/parking-canopy.js'
export type { ParkingCanopyOptions } from './models/parking-canopy.js'
export { createRoad, roadParameters } from './models/road.js'
export type { RoadOptions } from './models/road.js'
export { createFence, fenceParameters } from './models/fence.js'
export type { FenceOptions } from './models/fence.js'
export { createTree, treeParameters } from './models/tree.js'
export type { TreeOptions } from './models/tree.js'
export { mountSolarArray } from './roof.js'
export { createIndustrialMaterial, industrialFinishes } from './materials.js'
export type { IndustrialFinish } from './materials.js'

/** Create an independently extensible registry with all built-in models. */
export function createModelRegistry(): ModelRegistry {
  return new ModelRegistry([
    { type: 'factory', parameters: factoryParameters, create: generateFactory },
    { type: 'office', parameters: officeParameters, create: generateOffice },
    { type: 'warehouse', parameters: warehouseParameters, create: generateWarehouse },
    { type: 'guardhouse', parameters: guardhouseParameters, create: generateGuardhouse },
    { type: 'parking-canopy', parameters: parkingCanopyParameters, create: generateParkingCanopy },
    { type: 'road', parameters: roadParameters, create: generateRoad },
    { type: 'fence', parameters: fenceParameters, create: generateFence },
    { type: 'tree', parameters: treeParameters, create: generateTree },
    { type: 'solar-panel', parameters: solarPanelParameters, create: generateSolarPanel },
    { type: 'solar-array', parameters: solarArrayParameters, create: generateSolarArray },
    { type: 'solar-inverter', parameters: solarInverterParameters, create: generateSolarInverter },
    { type: 'solar-combiner', parameters: solarCombinerParameters, create: generateSolarCombiner },
    {
      type: 'compact-substation',
      parameters: compactSubstationParameters,
      create: generateCompactSubstation,
    },
    {
      type: 'battery-container',
      parameters: batteryContainerParameters,
      create: generateBatteryContainer,
    },
    {
      type: 'storage-converter',
      parameters: storageConverterParameters,
      create: generateStorageConverter,
    },
    { type: 'dc-charger', parameters: dcChargerParameters, create: generateDcCharger },
  ])
}
