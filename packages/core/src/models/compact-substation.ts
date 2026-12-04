import { Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'
import { addFrontLouvers } from './equipment-details.js'

export const compactSubstationParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Housing length',
    description: 'Housing length along X.',
    group: 'Dimensions',
    default: 4.8,
    min: 3.8,
    max: 7,
    step: 0.1,
    unit: 'm',
  },
  depth: {
    kind: 'number',
    label: 'Housing depth',
    description: 'Housing depth along Z.',
    group: 'Dimensions',
    default: 2.45,
    min: 1.85,
    max: 3.6,
    step: 0.05,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Eave height',
    description: 'Grade to the underside of the roof cap.',
    group: 'Dimensions',
    default: 2.5,
    min: 2.15,
    max: 3.1,
    step: 0.05,
    unit: 'm',
  },
  housingColor: {
    kind: 'color',
    label: 'Housing color',
    description: 'Finish of the exterior panels and doors.',
    group: 'Finishes',
    default: '#b6b6a8',
  },
})

export type CompactSubstationOptions = OptionsOf<typeof compactSubstationParameters>

/** Create a ground-centered substation with three service compartments along +Z. */
export function createCompactSubstation(options?: Partial<CompactSubstationOptions>, id?: string) {
  return generateCompactSubstation(options, id)
}

export function generateCompactSubstation(input?: unknown, id?: string) {
  const p = resolveParameters(compactSubstationParameters, input)
  const baseTop = 0.25
  const front = p.depth / 2
  const doorHeight = p.height - baseTop - 0.23
  const doorY = baseTop + 0.1 + doorHeight / 2
  return buildModel('compact-substation', id, p, (root, resources) => {
    const boxes = new BoxBatches(root, resources, {
      foundation: { material: resources.own(createIndustrialMaterial('concrete', '#a6a29a')) },
      wall: { material: resources.own(createIndustrialMaterial('fiberCement', p.housingColor)) },
      door: { material: resources.own(createIndustrialMaterial('cladding', p.housingColor)) },
      roof: { material: resources.own(createIndustrialMaterial('roof', '#646e66')) },
      vent: { material: resources.own(createIndustrialMaterial('polymer', '#343b38')) },
      trim: { material: resources.own(createIndustrialMaterial('paintedMetal', '#636f66')) },
      warning: { material: resources.own(createIndustrialMaterial('paintedMetal', '#b49b5d')) },
    })
    boxes.add(
      'foundation',
      [p.length + 0.32, baseTop, p.depth + 0.34],
      [0, baseTop / 2, 0],
      'foundation/plinth',
    )
    boxes.add(
      'wall',
      [p.length, p.height - baseTop, p.depth],
      [0, (p.height + baseTop) / 2, 0],
      'enclosure/housing',
    )
    boxes.add('roof', [p.length + 0.25, 0.14, p.depth + 0.24], [0, p.height + 0.07, 0], 'roof/cap')
    boxes.add(
      'roof',
      [p.length + 0.14, 0.035, p.depth + 0.14],
      [0, p.height + 0.1575, 0],
      'roof/weather-skin',
    )
    for (const [index, seam] of [-0.3, 0.3].entries()) {
      boxes.add(
        'trim',
        [0.04, 0.025, p.depth + 0.07],
        [seam * p.length, p.height + 0.1875, 0],
        'roof/seam/' + index,
      )
    }
    for (const [bay, offset, width] of [
      ['switchgear', -0.35, 0.25],
      ['transformer/left', -0.1, 0.19],
      ['transformer/right', 0.1, 0.19],
      ['distribution', 0.35, 0.25],
    ] as const) {
      const x = offset * p.length
      const leafWidth = width * p.length
      const leafFront = front + 0.054
      boxes.add('trim', [leafWidth, doorHeight, 0.026], [x, doorY, front + 0.013], bay + '/frame')
      boxes.add(
        'door',
        [leafWidth - 0.036, doorHeight - 0.034, 0.028],
        [x, doorY, front + 0.04],
        bay + '/door',
      )
      const rightHinge = bay === 'transformer/right'
      const latchSide = rightHinge ? -1 : 1
      boxes.add(
        'vent',
        [0.036, 0.14, 0.036],
        [x + latchSide * (leafWidth / 2 - 0.085), doorY - 0.13, leafFront + 0.018],
        bay + '/latch',
      )
      for (const [hinge, y] of [doorY - doorHeight * 0.37, doorY + doorHeight * 0.37].entries()) {
        boxes.add(
          'trim',
          [0.048, 0.12, 0.035],
          [x - latchSide * (leafWidth / 2 - 0.022), y, leafFront + 0.004],
          bay + '/hinge/' + hinge,
        )
      }
      if (bay.startsWith('transformer')) {
        addFrontLouvers(
          boxes,
          [leafWidth - 0.24, doorHeight * 0.27],
          [x, doorY - doorHeight * 0.28, leafFront],
          7,
          bay + '/intake',
        )
        addFrontLouvers(
          boxes,
          [leafWidth - 0.24, doorHeight * 0.2],
          [x, doorY + doorHeight * 0.27, leafFront],
          5,
          bay + '/exhaust',
        )
      } else {
        boxes.add(
          'warning',
          [0.15, 0.11, 0.012],
          [x, doorY + doorHeight * 0.27, leafFront + 0.006],
          bay + '/warning-plate',
        )
      }
    }
    for (const [index, side] of [-1, 1].entries()) {
      for (let rib = 0; rib < 5; rib++) {
        boxes.add(
          'trim',
          [0.028, p.height - baseTop - 0.24, 0.04],
          [
            side * (p.length / 2 + 0.008),
            (baseTop + p.height) / 2,
            (rib / 4 - 0.5) * p.depth * 0.76,
          ],
          'enclosure/side/' + index + '/seam/' + rib,
        )
      }
    }
    boxes.flush()
    return { service: new Vector3(0, baseTop, front + 0.054) }
  })
}
