import { Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'
import { addFrontLouvers } from './equipment-details.js'

export const storageConverterParameters = defineParameters({
  bays: {
    kind: 'number',
    label: 'Cabinet bays',
    description: 'Number of cabinet bays along X.',
    group: 'Dimensions',
    default: 3,
    min: 2,
    max: 4,
    step: 1,
    integer: true,
  },
  bayWidth: {
    kind: 'number',
    label: 'Bay width',
    description: 'Width of each enclosure bay along X.',
    group: 'Dimensions',
    default: 0.66,
    min: 0.55,
    max: 0.9,
    step: 0.01,
    unit: 'm',
  },
  depth: {
    kind: 'number',
    label: 'Cabinet depth',
    description: 'Depth of the cabinet along Z.',
    group: 'Dimensions',
    default: 0.94,
    min: 0.72,
    max: 1.4,
    step: 0.01,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Cabinet height',
    description: 'Height from the base to the top of the enclosure.',
    group: 'Dimensions',
    default: 2.12,
    min: 1.8,
    max: 2.55,
    step: 0.01,
    unit: 'm',
  },
  doorColor: {
    kind: 'color',
    label: 'Door color',
    description: 'Finish of the service doors.',
    group: 'Finishes',
    default: '#a6b3b2',
  },
})

export type StorageConverterOptions = OptionsOf<typeof storageConverterParameters>

/** Create a ground-mounted storage power converter with front service access. */
export function createStorageConverter(options?: Partial<StorageConverterOptions>, id?: string) {
  return generateStorageConverter(options, id)
}

export function generateStorageConverter(input?: unknown, id?: string) {
  const p = resolveParameters(storageConverterParameters, input)
  const width = p.bays * p.bayWidth
  const front = p.depth / 2
  const base = 0.14
  const header = 0.21
  const doorHeight = p.height - base - header - 0.09
  const doorY = base + 0.047 + doorHeight / 2
  const doorFace = front + 0.047

  return buildModel('storage-converter', id, p, (root, resources) => {
    const boxes = new BoxBatches(root, resources, {
      chassis: { material: resources.own(createIndustrialMaterial('paintedMetal', '#647578')) },
      door: { material: resources.own(createIndustrialMaterial('cladding', p.doorColor)) },
      vent: { material: resources.own(createIndustrialMaterial('polymer', '#28363b')) },
      trim: { material: resources.own(createIndustrialMaterial('paintedMetal', '#617277')) },
      screen: { material: resources.own(createIndustrialMaterial('glazing', '#4d6c72')) },
      indicator: { material: resources.own(createIndustrialMaterial('paintedMetal', '#899a74')) },
    })
    boxes.add('vent', [width + 0.075, base, p.depth + 0.085], [0, base / 2, 0], 'base/skid')
    boxes.add(
      'chassis',
      [width, p.height - base - 0.037, p.depth],
      [0, (p.height + base - 0.037) / 2, 0],
      'enclosure/chassis',
    )
    boxes.add(
      'chassis',
      [width + 0.095, 0.037, p.depth + 0.092],
      [0, p.height - 0.0185, 0],
      'roof/cap',
    )
    boxes.add(
      'trim',
      [width + 0.038, header - 0.042, 0.061],
      [0, p.height - header / 2 - 0.029, front + 0.029],
      'enclosure/top-air-duct',
    )
    for (let bay = 0; bay < p.bays; bay++) {
      const x = (bay + 0.5) * p.bayWidth - width / 2
      const part = 'bay/' + bay
      boxes.add(
        'vent',
        [p.bayWidth - 0.024, doorHeight, 0.018],
        [x, doorY, front + 0.009],
        part + '/seal',
      )
      boxes.add(
        'door',
        [p.bayWidth - 0.043, doorHeight - 0.024, 0.029],
        [x, doorY, doorFace - 0.0145],
        part + '/door',
      )
      boxes.add(
        'vent',
        [0.039, 0.15, 0.03],
        [x + p.bayWidth / 2 - 0.069, doorY, doorFace + 0.015],
        part + '/latch',
      )
      addFrontLouvers(
        boxes,
        [p.bayWidth - 0.22, doorHeight * 0.29],
        [x - 0.025, doorY - doorHeight * 0.24, doorFace],
        7,
        part + '/intake',
      )
      if (bay === 0) {
        boxes.add(
          'vent',
          [0.25, 0.16, 0.024],
          [x - 0.018, doorY + doorHeight * 0.24, doorFace + 0.012],
          part + '/control/bezel',
        )
        boxes.add(
          'screen',
          [0.164, 0.072, 0.011],
          [x - 0.018, doorY + doorHeight * 0.24 + 0.016, doorFace + 0.0295],
          part + '/control/display',
        )
        boxes.add(
          'indicator',
          [0.035, 0.01, 0.01],
          [x - 0.018, doorY + doorHeight * 0.24 - 0.039, doorFace + 0.028],
          part + '/control/indicator',
        )
      } else {
        addFrontLouvers(
          boxes,
          [p.bayWidth - 0.22, doorHeight * 0.22],
          [x - 0.025, doorY + doorHeight * 0.24, doorFace],
          5,
          part + '/exhaust',
        )
      }
    }
    boxes.flush()
    return { service: new Vector3(0, 0, doorFace) }
  })
}
