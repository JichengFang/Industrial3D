import {
  factoryParameters,
  fenceParameters,
  guardhouseParameters,
  officeParameters,
  parkingCanopyParameters,
  roadParameters,
  treeParameters,
  warehouseParameters,
  solarArrayParameters,
  solarPanelParameters,
  type ParameterSchema,
  type ParameterValues,
} from '@industrial3d/core'
import {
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
]
