import {
  batteryContainerParameters,
  compactSubstationParameters,
  dcChargerParameters,
  factoryParameters,
  fenceParameters,
  guardhouseParameters,
  officeParameters,
  parkingCanopyParameters,
  roadParameters,
  treeParameters,
  warehouseParameters,
  solarArrayParameters,
  solarCombinerParameters,
  solarInverterParameters,
  solarPanelParameters,
  storageConverterParameters,
  type ParameterSchema,
  type ParameterValues,
} from '@industrial3d/core'
import {
  energyStationGenerator,
  factoryExamples,
  industrialParkGenerator,
  logisticsCampusGenerator,
  rooftopHeatmapGenerator,
  serviceYardGenerator,
} from '@industrial3d/examples'

interface Example {
  label: string
  id: string
  parameters: ParameterValues
}

interface Entry {
  type: string
  name: string
  category: string
  generator: string
  exampleSource?: string
  description: string
  schema: ParameterSchema
  examples: readonly Example[]
}

export const catalog: readonly Entry[] = [
  {
    type: 'factory',
    generator: 'createFactory',
    name: 'Industrial factory',
    category: 'Architecture',
    description: 'Corrugated cladding, recessed openings and standing-seam roofing.',
    schema: factoryParameters,
    examples: factoryExamples,
  },
  {
    type: 'office',
    generator: 'createOffice',
    name: 'Office building',
    category: 'Architecture',
    description:
      'Multi-story office with a sheltered lobby, curtain-wall bays and rooftop equipment.',
    schema: officeParameters,
    examples: [
      { label: 'Campus administration', id: 'campus-office', parameters: {} },
      {
        label: 'Compact branch office',
        id: 'branch-office',
        parameters: { length: 18, width: 12, floors: 3, bayWidth: 2.5, rooftopEquipment: false },
      },
    ],
  },
  {
    type: 'warehouse',
    generator: 'createWarehouse',
    name: 'Loading warehouse',
    category: 'Architecture',
    description:
      'Distribution hall with recessed sectional doors, dock fenders and a continuous canopy.',
    schema: warehouseParameters,
    examples: [
      { label: 'Distribution hall', id: 'distribution-hall', parameters: {} },
      {
        label: 'Local warehouse',
        id: 'local-warehouse',
        parameters: { length: 27, width: 17, height: 6.5, docks: 4, canopy: false },
      },
    ],
  },
  {
    type: 'guardhouse',
    generator: 'createGuardhouse',
    name: 'Gatehouse',
    category: 'Architecture',
    description: 'Single-story gatehouse with wraparound service glazing and a sheltered entrance.',
    schema: guardhouseParameters,
    examples: [
      { label: 'Main gatehouse', id: 'main-gatehouse', parameters: {} },
      {
        label: 'Compact gatehouse',
        id: 'compact-gatehouse',
        parameters: {
          length: 3.2,
          width: 2.5,
          height: 2.5,
          frontCanopy: false,
          wallColor: '#c5b79c',
        },
      },
    ],
  },
  {
    type: 'parking-canopy',
    generator: 'createParkingCanopy',
    name: 'Steel parking canopy',
    category: 'Infrastructure',
    description: 'Rear-supported steel carport with an open entry and a standing-seam roof.',
    schema: parkingCanopyParameters,
    examples: [
      { label: 'Staff parking', id: 'staff-parking', parameters: {} },
      {
        label: 'Two-bay canopy',
        id: 'visitor-parking',
        parameters: { bays: 2, bayWidth: 2.85, depth: 4.8, pitch: 11, roofColor: '#7d898b' },
      },
    ],
  },
  {
    type: 'solar-panel',
    generator: 'createSolarPanel',
    name: 'Solar module',
    category: 'Energy',
    description: 'Framed photovoltaic glass with procedural cells and an adjustable stand.',
    schema: solarPanelParameters,
    examples: [
      { label: 'Portrait module', id: 'portrait-module', parameters: {} },
      {
        label: 'Landscape module',
        id: 'landscape-module',
        parameters: { orientation: 'landscape', tilt: 27 },
      },
      {
        label: 'Unmounted module',
        id: 'bare-module',
        parameters: { stand: false, tilt: 0, cellRows: 10 },
      },
    ],
  },
  {
    type: 'solar-array',
    generator: 'createSolarArray',
    name: 'Solar array',
    category: 'Energy',
    description: 'A regular grid of instanced modules with addressable colors.',
    schema: solarArrayParameters,
    examples: [
      { label: 'Standard rooftop', id: 'standard-rooftop', parameters: {} },
      {
        label: 'Landscape rows',
        id: 'landscape-rows',
        parameters: { rows: 5, columns: 8, orientation: 'landscape', tilt: 24, rowGap: 0.8 },
      },
      {
        label: '10,000 modules',
        id: 'large-array',
        parameters: { rows: 100, columns: 100, tilt: 12 },
      },
    ],
  },
  {
    type: 'solar-inverter',
    generator: 'createSolarInverter',
    name: 'Solar string inverter',
    category: 'Energy',
    description: 'Wall-mounted inverter with a finned heat sink and underside connectors.',
    schema: solarInverterParameters,
    examples: [
      { label: 'Six-input inverter', id: 'six-input-inverter', parameters: {} },
      {
        label: 'Compact inverter',
        id: 'compact-inverter',
        parameters: { width: 0.55, height: 0.42, depth: 0.18, dcInputs: 2, coverColor: '#a9b7b1' },
      },
    ],
  },
  {
    type: 'solar-combiner',
    generator: 'createSolarCombiner',
    name: 'Solar DC combiner box',
    category: 'Energy',
    description: 'Wall-mounted cabinet with a hinged access door and underside cable glands.',
    schema: solarCombinerParameters,
    examples: [
      { label: 'Six-inlet combiner', id: 'six-inlet-combiner', parameters: {} },
      {
        label: 'Wide twelve-inlet combiner',
        id: 'wide-combiner',
        parameters: {
          width: 0.81,
          height: 0.8,
          depth: 0.29,
          stringInputs: 12,
          doorColor: '#c6c1ae',
        },
      },
    ],
  },
  {
    type: 'compact-substation',
    generator: 'createCompactSubstation',
    name: 'Compact substation',
    category: 'Energy',
    description: 'Pad-mounted housing with switchgear, transformer and distribution compartments.',
    schema: compactSubstationParameters,
    examples: [
      { label: 'Three-compartment substation', id: 'three-compartment-substation', parameters: {} },
      {
        label: 'Wide substation',
        id: 'wide-substation',
        parameters: { length: 6.2, depth: 2.8, height: 2.7, housingColor: '#aebbb0' },
      },
    ],
  },
  {
    type: 'battery-container',
    generator: 'createBatteryContainer',
    name: 'Battery storage container',
    category: 'Energy',
    description: 'Skid-mounted enclosure with rack access doors and an end cooling module.',
    schema: batteryContainerParameters,
    examples: [
      { label: 'Four-door storage container', id: 'four-door-container', parameters: {} },
      {
        label: 'Six-door storage container',
        id: 'six-door-container',
        parameters: { length: 8.1, depth: 2.65, height: 3.1, rackDoors: 6, doorColor: '#b4c0c2' },
      },
    ],
  },
  {
    type: 'storage-converter',
    generator: 'createStorageConverter',
    name: 'Storage power converter',
    category: 'Energy',
    description: 'Multi-bay converter cabinet with separate controls and louvered airflow paths.',
    schema: storageConverterParameters,
    examples: [
      { label: 'Three-bay converter', id: 'three-bay-converter', parameters: {} },
      {
        label: 'Two-bay converter',
        id: 'two-bay-converter',
        parameters: { bays: 2, bayWidth: 0.75, depth: 0.85, height: 1.9, doorColor: '#bebdaf' },
      },
    ],
  },
  {
    type: 'dc-charger',
    generator: 'createDcCharger',
    name: 'DC fast charger',
    category: 'Energy',
    description:
      'Ground-mounted charging cabinet with a display, holstered connectors and cable loops.',
    schema: dcChargerParameters,
    examples: [
      { label: 'Dual-connector charger', id: 'dual-charger', parameters: {} },
      {
        label: 'Compact single-connector charger',
        id: 'single-charger',
        parameters: {
          width: 0.48,
          height: 1.68,
          depth: 0.36,
          connectors: 'single',
          accentColor: '#72846a',
        },
      },
    ],
  },
  {
    type: 'road',
    generator: 'createRoad',
    name: 'Site road',
    category: 'Infrastructure',
    description:
      'Straight road with procedural asphalt, lane markings, curbs and an optional crossing.',
    schema: roadParameters,
    examples: [
      { label: 'Campus avenue', id: 'campus-avenue', parameters: {} },
      {
        label: 'Service road',
        id: 'service-road',
        parameters: {
          length: 23,
          lanes: 1,
          laneWidth: 3.6,
          shoulderWidth: 0.45,
          sidewalk: false,
          crossing: false,
        },
      },
    ],
  },
  {
    type: 'fence',
    generator: 'createFence',
    name: 'Perimeter fence',
    category: 'Infrastructure',
    description:
      'Steel picket fence or precast perimeter wall with a configurable double-leaf gate.',
    schema: fenceParameters,
    examples: [
      { label: 'Steel picket fence', id: 'steel-picket', parameters: {} },
      {
        label: 'Precast perimeter wall',
        id: 'precast-wall',
        parameters: {
          length: 15,
          height: 2.6,
          style: 'solid',
          gate: false,
          finishColor: '#a39c88',
        },
      },
    ],
  },
  {
    type: 'tree',
    generator: 'createTree',
    name: 'Landscape tree',
    category: 'Landscape',
    description: 'Seeded deciduous or conifer forms built from instanced foliage.',
    schema: treeParameters,
    examples: [
      { label: 'Deciduous verge tree', id: 'verge-tree', parameters: {} },
      {
        label: 'Evergreen screen',
        id: 'evergreen-screen',
        parameters: {
          height: 7.4,
          crownWidth: 3.5,
          habit: 'conifer',
          leafColor: '#697c6e',
          seed: 63,
        },
      },
    ],
  },
  {
    type: 'industrial-park',
    generator: 'createIndustrialPark',
    exampleSource: './industrial-park.js',
    name: 'Industrial solar park',
    category: 'Examples',
    description: 'A fictional site with three halls, rooftop arrays and access roads.',
    schema: industrialParkGenerator.parameters,
    examples: [
      { label: 'Commissioned site', id: 'commissioned-site', parameters: {} },
      { label: 'Bare site', id: 'bare-site', parameters: { rooftopSolar: false } },
    ],
  },
  {
    type: 'rooftop-heatmap',
    generator: 'createRooftopHeatmap',
    exampleSource: './rooftop-heatmap.js',
    name: 'Rooftop power heatmap',
    category: 'Examples',
    description: 'A flat-roof factory with a six-panel solar array and simulated power readings.',
    schema: rooftopHeatmapGenerator.parameters,
    examples: [{ label: 'Six-panel demonstration', id: 'six-panel-rooftop', parameters: {} }],
  },
  {
    type: 'logistics-campus',
    generator: 'createLogisticsCampus',
    exampleSource: './logistics-campus.js',
    name: 'Logistics campus',
    category: 'Examples',
    description:
      'Warehouse, offices, marked avenues and perimeter landscaping in a fictional distribution campus.',
    schema: logisticsCampusGenerator.parameters,
    examples: [
      { label: 'Landscaped campus', id: 'landscaped-campus', parameters: {} },
      {
        label: 'Open campus',
        id: 'open-campus',
        parameters: { perimeter: false, landscaping: false },
      },
    ],
  },
  {
    type: 'service-yard',
    generator: 'createServiceYard',
    exampleSource: './service-yard.js',
    name: 'Equipment service yard',
    category: 'Examples',
    description: 'Maintenance hall, access road and site facilities loaded from a scene JSON file.',
    schema: serviceYardGenerator.parameters,
    examples: [
      { label: 'Service yard', id: 'yard-from-json', parameters: {} },
      { label: 'Rooftop workshop', id: 'rooftop-workshop', parameters: { rooftopWorkshop: true } },
    ],
  },
  {
    type: 'energy-station',
    generator: 'createEnergyStation',
    exampleSource: './energy-station.js',
    name: 'Energy stations',
    category: 'Examples',
    description:
      'Three portable scene files for photovoltaic generation, battery storage and EV charging.',
    schema: energyStationGenerator.parameters,
    examples: [
      {
        label: 'Photovoltaic station',
        id: 'photovoltaic-station',
        parameters: { site: 'photovoltaic' },
      },
      { label: 'Storage station', id: 'storage-station', parameters: { site: 'storage' } },
      { label: 'Charging station', id: 'charging-station', parameters: { site: 'charging' } },
    ],
  },
]
