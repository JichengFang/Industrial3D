import { Vector3 } from 'three'
import { BoxBatches, dimensionTolerance } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, ModelConfigError, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const warehouseParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Length',
    description: 'Length of the loading elevation along X.',
    group: 'Dimensions',
    default: 49,
    min: 18,
    max: 144,
    step: 0.5,
    unit: 'm',
  },
  width: {
    kind: 'number',
    label: 'Width',
    description: 'Depth of the hall along Z.',
    group: 'Dimensions',
    default: 27,
    min: 12,
    max: 75,
    step: 0.5,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Eave height',
    description: 'Height to the roof deck.',
    group: 'Dimensions',
    default: 8.2,
    min: 5,
    max: 18,
    step: 0.05,
    unit: 'm',
  },
  docks: {
    kind: 'number',
    label: 'Loading docks',
    description: 'Number of sectional dock doors on the +Z elevation.',
    group: 'Loading',
    default: 6,
    min: 1,
    max: 20,
    step: 1,
    integer: true,
  },
  dockWidth: {
    kind: 'number',
    label: 'Dock door width',
    description: 'Clear width of each loading door.',
    group: 'Loading',
    default: 3,
    min: 2.4,
    max: 5,
    step: 0.05,
    unit: 'm',
  },
  canopy: {
    kind: 'boolean',
    label: 'Loading canopy',
    description: 'Adds a continuous canopy and its support braces above the dock row.',
    group: 'Loading',
    default: true,
  },
  wallColor: {
    kind: 'color',
    label: 'Cladding color',
    description: 'Paint color of the warehouse cladding.',
    group: 'Finishes',
    default: '#a7a99b',
  },
  roofColor: {
    kind: 'color',
    label: 'Roof metal',
    description: 'Standing-seam roof finish.',
    group: 'Finishes',
    default: '#7e8988',
  },
})

export type WarehouseOptions = OptionsOf<typeof warehouseParameters>

/** Create a loading warehouse centered on XZ. Dock 0 is the leftmost dock when viewed from +Z. */
export function createWarehouse(options?: Partial<WarehouseOptions>, id?: string) {
  return generateWarehouse(options, id)
}

export function generateWarehouse(input?: unknown, id?: string) {
  const p = resolveParameters(warehouseParameters, input)
  const pitch = (p.length - 4) / p.docks
  if (pitch + dimensionTolerance < p.dockWidth + 1.05) {
    throw new ModelConfigError(
      'docks',
      'Loading docks require 1.05 m between doors and 2 m at each end',
    )
  }
  const front = p.width / 2
  const doorBottom = 1.02
  const doorHeight = Math.min(3.42, p.height - 2.1)
  const doorTop = doorBottom + doorHeight

  return buildModel('warehouse', id, p, (root, resources) => {
    const batches = new BoxBatches(root, resources, {
      base: { material: resources.own(createIndustrialMaterial('concrete', '#a7a298')) },
      wall: { material: resources.own(createIndustrialMaterial('cladding', p.wallColor)) },
      seam: {
        material: resources.own(createIndustrialMaterial('cladding', '#8e9288')),
        castShadow: false,
      },
      deck: { material: resources.own(createIndustrialMaterial('roof', p.roofColor)) },
      trim: { material: resources.own(createIndustrialMaterial('paintedMetal', '#49565a')) },
      door: { material: resources.own(createIndustrialMaterial('galvanizedSteel', '#879a9d')) },
      rubber: { material: resources.own(createIndustrialMaterial('polymer')) },
      marker: { material: resources.own(createIndustrialMaterial('paintedMetal', '#b79a5f')) },
      glass: { material: resources.own(createIndustrialMaterial('glazing')) },
    })
    const anchors: Record<string, Vector3> = { loading: new Vector3(0, doorBottom, front) }
    batches.add('base', [p.length, doorBottom, p.width], [0, doorBottom / 2, 0], 'foundation')
    const wallHeight = p.height - doorBottom
    const wallY = (p.height + doorBottom) / 2
    batches.add('wall', [p.length, wallHeight, 0.26], [0, wallY, -front + 0.13], 'rear/wall')
    for (const sign of [-1, 1]) {
      const x = sign * (p.length / 2 - 0.13)
      batches.add('wall', [0.26, wallHeight, p.width - 0.52], [x, wallY, 0], 'side/wall')
      for (let z = -front + 0.42; z < front; z += 0.68) {
        batches.add('seam', [0.042, wallHeight, 0.053], [x + sign * 0.139, wallY, z], 'side/seam')
      }
    }
    batches.add(
      'wall',
      [p.length, p.height - doorTop, 0.26],
      [0, (p.height + doorTop) / 2, front - 0.13],
      'front/lintel',
    )
    for (const sign of [-1, 1]) {
      batches.add(
        'wall',
        [2, doorHeight, 0.26],
        [sign * (p.length / 2 - 1), doorBottom + doorHeight / 2, front - 0.13],
        'front/return',
      )
    }
    for (let dock = 0; dock < p.docks; dock++) {
      const x = (dock - (p.docks - 1) / 2) * pitch
      const y = doorBottom + doorHeight / 2
      const id = 'dock/' + dock
      const flank = (pitch - p.dockWidth) / 2
      anchors[id] = new Vector3(x, doorBottom, front)
      for (const sign of [-1, 1]) {
        batches.add(
          'wall',
          [flank, doorHeight, 0.26],
          [x + sign * (p.dockWidth / 2 + flank / 2), y, front - 0.13],
          id + '/wall',
        )
        batches.add(
          'rubber',
          [0.23, doorHeight, 0.32],
          [x + (sign * p.dockWidth) / 2, y, front + 0.11],
          id + '/seal',
        )
        batches.add(
          'rubber',
          [0.25, 0.19, 0.26],
          [x + sign * p.dockWidth * 0.42, doorBottom - 0.13, front + 0.11],
          id + '/bumper',
        )
        batches.add(
          'marker',
          [0.13, 0.76, 0.13],
          [x + sign * (p.dockWidth / 2 + 0.31), 0.38, front + 0.43],
          id + '/bollard',
        )
      }
      batches.add('door', [p.dockWidth, doorHeight, 0.11], [x, y, front - 0.16], id + '/door')
      batches.add(
        'rubber',
        [p.dockWidth + 0.2, 0.22, 0.31],
        [x, doorTop, front + 0.12],
        id + '/head-seal',
      )
      for (let slat = 1; slat <= 8; slat++) {
        batches.add(
          'trim',
          [p.dockWidth - 0.18, 0.02, 0.024],
          [x, doorBottom + (slat * doorHeight) / 9, front - 0.096],
          id + '/slat',
        )
      }
      if (p.height - doorTop > 1.4) {
        batches.add(
          'glass',
          [p.dockWidth * 0.72, 0.46, 0.08],
          [x, p.height - 0.58, front + 0.028],
          id + '/clerestory',
        )
      }
    }
    if (p.canopy) {
      const y = doorTop + 0.39
      batches.add('deck', [p.length - 2.4, 0.17, 2.45], [0, y, front + 1.12], 'loading/canopy')
      batches.add(
        'trim',
        [p.length - 2.35, 0.28, 0.16],
        [0, y, front + 2.36],
        'loading/canopy-fascia',
      )
      for (let i = 0; i <= p.docks; i++) {
        const x = (i - p.docks / 2) * pitch
        batches.add(
          'trim',
          [0.11, 0.11, 2.18],
          [x, y - 0.15, front + 1.04],
          'loading/canopy-joist/' + i,
        )
        batches.add(
          'trim',
          [0.088, 0.088, 1.26],
          [x, y - 0.53, front + 0.51],
          'loading/canopy-brace/' + i,
          [-0.58, 0, 0],
        )
      }
    }
    batches.add(
      'deck',
      [p.length + 0.55, 0.24, p.width + 0.55],
      [0, p.height + 0.12, 0],
      'roof/deck',
    )
    for (let x = -p.length / 2 + 0.49; x < p.length / 2; x += 0.95) {
      batches.add('trim', [0.037, 0.046, p.width + 0.39], [x, p.height + 0.246, 0], 'roof/seam')
    }
    for (const sign of [-1, 1]) {
      batches.add(
        'trim',
        [p.length + 0.56, 0.22, 0.15],
        [0, p.height + 0.22, sign * (front + 0.21)],
        'roof/edge',
      )
    }
    batches.flush()
    return { ...anchors, roof: new Vector3(0, p.height + 0.27, 0) }
  })
}
