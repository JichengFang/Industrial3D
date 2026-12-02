import {
  factoryParameters,
  solarArrayParameters,
  solarPanelParameters,
  type ParameterSchema,
  type ParameterValues,
} from '@industrial3d/core'
import { factoryExamples, industrialParkGenerator } from '@industrial3d/examples'

interface Example {
  label: string
  id: string
  parameters: ParameterValues
}

interface Entry {
  type: string
  name: string
  category: string
  description: string
  schema: ParameterSchema
  examples: readonly Example[]
}

export const catalog: readonly Entry[] = [
  {
    type: 'factory',
    name: 'Industrial factory',
    category: 'Architecture',
    description: 'Corrugated cladding, recessed openings and standing-seam roofing.',
    schema: factoryParameters,
    examples: factoryExamples,
  },
  {
    type: 'solar-panel',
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
    type: 'industrial-park',
    name: 'Industrial solar park',
    category: 'Examples',
    description: 'A fictional site with three halls, rooftop arrays and access roads.',
    schema: industrialParkGenerator.parameters,
    examples: [
      { label: 'Commissioned site', id: 'commissioned-site', parameters: {} },
      { label: 'Bare site', id: 'bare-site', parameters: { rooftopSolar: false } },
    ],
  },
]
