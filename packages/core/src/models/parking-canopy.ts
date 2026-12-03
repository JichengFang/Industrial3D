import { Vector3, type Vector3Tuple } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const parkingCanopyParameters = defineParameters({
  bays: {
    kind: 'number',
    label: 'Parking bays',
    description: 'Number of parking spaces along X.',
    group: 'Dimensions',
    default: 4,
    min: 1,
    max: 16,
    step: 1,
    integer: true,
  },
  bayWidth: {
    kind: 'number',
    label: 'Bay width',
    description: 'Distance between adjacent rear column centerlines.',
    group: 'Dimensions',
    default: 2.7,
    min: 2.4,
    max: 4,
    step: 0.05,
    unit: 'm',
  },
  depth: {
    kind: 'number',
    label: 'Roof depth',
    description: 'Horizontal projection of the roof deck along Z.',
    group: 'Dimensions',
    default: 5.4,
    min: 4,
    max: 7,
    step: 0.1,
    unit: 'm',
  },
  clearance: {
    kind: 'number',
    label: 'Minimum clearance',
    description: 'Minimum height under the roof framing above the parking area.',
    group: 'Dimensions',
    default: 2.25,
    min: 1.9,
    max: 3.5,
    step: 0.05,
    unit: 'm',
  },
  pitch: {
    kind: 'number',
    label: 'Roof pitch',
    description: 'Roof angle above horizontal, rising toward the +Z entry.',
    group: 'Roof',
    default: 7,
    min: 3,
    max: 12,
    step: 0.5,
    unit: '°',
  },
  steelColor: {
    kind: 'color',
    label: 'Frame color',
    description: 'Finish of the steel columns, cantilever arms and braces.',
    group: 'Finishes',
    default: '#5d6963',
  },
  roofColor: {
    kind: 'color',
    label: 'Roof color',
    description: 'Finish of the standing-seam roof.',
    group: 'Finishes',
    default: '#929b96',
  },
})

export type ParkingCanopyOptions = OptionsOf<typeof parkingCanopyParameters>

/** Create a rear-supported parking canopy with an open +Z entry. */
export function createParkingCanopy(options?: Partial<ParkingCanopyOptions>, id?: string) {
  return generateParkingCanopy(options, id)
}

export function generateParkingCanopy(input?: unknown, id?: string) {
  const p = resolveParameters(parkingCanopyParameters, input)
  const width = p.bays * p.bayWidth
  const roofWidth = width + 0.48
  const angle = (p.pitch * Math.PI) / 180
  const slope = Math.tan(angle)
  const rearZ = -p.depth / 2
  const columnZ = rearZ + 0.48
  const roofY = (z: number) => p.clearance + 0.69 + (z - rearZ) * slope
  const roofSpan = p.depth / Math.cos(angle)
  const rotation: Vector3Tuple = [-angle, 0, 0]

  return buildModel('parking-canopy', id, p, (root, resources) => {
    const batches = new BoxBatches(root, resources, {
      concrete: { material: resources.own(createIndustrialMaterial('concrete', '#98978f')) },
      steel: { material: resources.own(createIndustrialMaterial('paintedMetal', p.steelColor)) },
      roof: { material: resources.own(createIndustrialMaterial('roof', p.roofColor)) },
      trim: { material: resources.own(createIndustrialMaterial('galvanizedSteel', '#616b66')) },
    })
    const roofPart = (
      finish: string,
      size: Vector3Tuple,
      x: number,
      z: number,
      offset: number,
      part: string,
    ) => {
      batches.add(
        finish,
        size,
        [x, roofY(z) + offset * Math.cos(angle), z - offset * Math.sin(angle)],
        part,
        rotation,
      )
    }

    const footingHeight = 0.15
    const columnTop = roofY(columnZ) - 0.13
    const braceStartY = p.clearance + 0.11
    const braceEndZ = columnZ + 1.5
    const braceEndY = roofY(braceEndZ) - 0.21
    const braceRise = braceEndY - braceStartY
    for (let index = 0; index <= p.bays; index++) {
      const x = index * p.bayWidth - width / 2
      const part = 'frame/' + index
      batches.add(
        'concrete',
        [0.46, footingHeight, 0.46],
        [x, footingHeight / 2, columnZ],
        part + '/footing',
      )
      batches.add(
        'steel',
        [0.15, columnTop - footingHeight, 0.19],
        [x, (footingHeight + columnTop) / 2, columnZ],
        part + '/column',
      )
      roofPart('steel', [0.13, 0.19, roofSpan - 0.22], x, 0, -0.13, part + '/arm')
      batches.add(
        'steel',
        [0.085, 0.105, Math.hypot(1.5, braceRise)],
        [x, (braceStartY + braceEndY) / 2, (columnZ + braceEndZ) / 2],
        part + '/brace',
        [-Math.atan2(braceRise, 1.5), 0, 0],
      )
    }

    roofPart('roof', [roofWidth, 0.07, roofSpan], 0, 0, 0, 'roof/deck')
    for (const [edge, sign] of [
      ['west', -1],
      ['east', 1],
    ] as const) {
      roofPart(
        'trim',
        [0.07, 0.115, roofSpan],
        (sign * (roofWidth - 0.07)) / 2,
        0,
        -0.018,
        'roof/' + edge + '-fascia',
      )
    }
    const sheets = Math.ceil(roofWidth / 0.56)
    for (let index = 1; index < sheets; index++) {
      roofPart(
        'trim',
        [0.026, 0.027, roofSpan - 0.14],
        roofWidth * (index / sheets - 0.5),
        0,
        0.0485,
        'roof/seam/' + index,
      )
    }
    batches.add(
      'trim',
      [roofWidth, 0.035, 0.2],
      [0, roofY(rearZ) - 0.085, rearZ - 0.09],
      'roof/gutter-tray',
    )
    batches.add(
      'trim',
      [roofWidth, 0.075, 0.026],
      [0, roofY(rearZ) - 0.044, rearZ - 0.18],
      'roof/gutter-lip',
    )
    const drainX = -width / 2 - 0.09
    const drainHeight = roofY(rearZ) - 0.23
    batches.add(
      'trim',
      [0.064, drainHeight, 0.064],
      [drainX, drainHeight / 2 + 0.11, columnZ],
      'roof/downpipe',
    )
    batches.add(
      'trim',
      [0.064, 0.064, columnZ - rearZ + 0.14],
      [drainX, drainHeight + 0.11, (columnZ + rearZ - 0.14) / 2],
      'roof/downpipe-outlet',
    )
    batches.flush()
    return Object.fromEntries(
      Array.from({ length: p.bays }, (_, index) => [
        'bay/' + index,
        new Vector3((index + 0.5) * p.bayWidth - width / 2, 0, 0),
      ]),
    )
  })
}
