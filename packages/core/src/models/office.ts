import { Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const officeParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Length',
    description: 'Building length along X.',
    group: 'Dimensions',
    default: 27,
    min: 12,
    max: 84,
    step: 0.5,
    unit: 'm',
  },
  width: {
    kind: 'number',
    label: 'Width',
    description: 'Building depth along Z.',
    group: 'Dimensions',
    default: 16,
    min: 8,
    max: 42,
    step: 0.5,
    unit: 'm',
  },
  floors: {
    kind: 'number',
    label: 'Floors',
    description: 'Total number of stories including the lobby level.',
    group: 'Dimensions',
    default: 4,
    min: 2,
    max: 12,
    step: 1,
    integer: true,
  },
  floorHeight: {
    kind: 'number',
    label: 'Story height',
    description: 'Distance between finished floor levels.',
    group: 'Dimensions',
    default: 3.65,
    min: 2.8,
    max: 5,
    step: 0.05,
    unit: 'm',
  },
  bayWidth: {
    kind: 'number',
    label: 'Target bay width',
    description: 'Target glazing bay width. Each elevation distributes its bays evenly.',
    group: 'Facade',
    default: 3,
    min: 1.8,
    max: 5.5,
    step: 0.1,
    unit: 'm',
  },
  wallColor: {
    kind: 'color',
    label: 'Facade color',
    description: 'Color of the facade panels and piers.',
    group: 'Finishes',
    default: '#b3a58f',
  },
  glassColor: {
    kind: 'color',
    label: 'Glazing color',
    description: 'Tint of the office curtain-wall glazing.',
    group: 'Finishes',
    default: '#466571',
  },
  rooftopEquipment: {
    kind: 'boolean',
    label: 'Rooftop equipment',
    description: 'Adds a screened mechanical penthouse and vents.',
    group: 'Roof',
    default: true,
  },
})

export type OfficeOptions = OptionsOf<typeof officeParameters>

/** Create a multi-story office centered on XZ. The lobby faces +Z. */
export function createOffice(options?: Partial<OfficeOptions>, id?: string) {
  return generateOffice(options, id)
}

export function generateOffice(input?: unknown, id?: string) {
  const p = resolveParameters(officeParameters, input)
  const height = p.floors * p.floorHeight
  return buildModel('office', id, p, (root, resources) => {
    const altGlass = resources.own(createIndustrialMaterial('glazing', p.glassColor))
    altGlass.color.multiplyScalar(0.76)
    const batches = new BoxBatches(root, resources, {
      wall: { material: resources.own(createIndustrialMaterial('fiberCement', p.wallColor)) },
      band: { material: resources.own(createIndustrialMaterial('fiberCement', '#d2c8b7')) },
      base: { material: resources.own(createIndustrialMaterial('concrete', '#8e8c86')) },
      glass: { material: resources.own(createIndustrialMaterial('glazing', p.glassColor)) },
      glassAlt: { material: altGlass },
      frame: { material: resources.own(createIndustrialMaterial('paintedMetal', '#3f4b4d')) },
      roof: { material: resources.own(createIndustrialMaterial('roof', '#666f70')) },
      screen: { material: resources.own(createIndustrialMaterial('galvanizedSteel', '#868a83')) },
    })
    batches.add('base', [p.length, 0.28, p.width], [0, 0.14, 0], 'foundation')
    batches.add(
      'wall',
      [p.length - 0.42, height - 0.28, p.width - 0.42],
      [0, (height + 0.28) / 2, 0],
      'building-core',
    )

    const sides = ['front', 'east', 'rear', 'west'] as const
    for (const [index, side] of sides.entries()) {
      const angle = (index * Math.PI) / 2
      const cos = Math.round(Math.cos(angle))
      const sin = Math.round(Math.sin(angle))
      const along = index % 2 ? p.width : p.length
      const normal = (index % 2 ? p.length : p.width) / 2
      // An odd number of front bays puts the lobby on the facade's centerline.
      let count = Math.max(2, Math.round(along / p.bayWidth))
      if (side === 'front' && count % 2 === 0) count += 1
      const pitch = (along - 0.44) / count
      const add = (
        finish: string,
        u: number,
        y: number,
        d: number,
        w: number,
        h: number,
        depth: number,
        part: string,
      ) => {
        batches.add(
          finish,
          [w, h, depth],
          [u * cos + (normal + d) * sin, y, -u * sin + (normal + d) * cos],
          part,
          [0, angle, 0],
        )
      }
      for (let floor = 0; floor < p.floors; floor++) {
        const level = floor * p.floorHeight
        if (side === 'front' && floor === 0) {
          const span = (along - pitch) / 2
          for (const sign of [-1, 1])
            add(
              'band',
              (sign * (pitch + span)) / 2,
              level + 0.31,
              0.01,
              span,
              0.47,
              0.23,
              side + '/floor/' + floor,
            )
        } else {
          add('band', 0, level + 0.31, 0.01, along, 0.47, 0.23, side + '/floor/' + floor)
        }
        for (let bay = 0; bay < count; bay++) {
          const x = (bay - (count - 1) / 2) * pitch
          const lobby = side === 'front' && floor === 0 && bay === Math.floor(count / 2)
          const lower = lobby ? 0.13 : level + 0.63
          const upper = level + p.floorHeight - 0.25
          const glassWidth = pitch - 0.3
          const part = side + '/floor/' + floor + '/bay/' + bay
          add(
            (bay * 3 + floor + index) % 5 === 0 && !lobby ? 'glassAlt' : 'glass',
            x,
            (lower + upper) / 2,
            -0.11,
            glassWidth,
            upper - lower,
            0.08,
            part + (lobby ? '/lobby' : '/glass'),
          )
          add('frame', x, upper + 0.035, -0.067, glassWidth, 0.07, 0.1, part + '/head')
          for (const sign of [-1, 1]) {
            add(
              'frame',
              x + (sign * glassWidth) / 2,
              (lower + upper) / 2,
              -0.066,
              0.08,
              upper - lower,
              0.11,
              part + '/jamb',
            )
          }
          if (lobby) {
            add(
              'frame',
              x,
              (lower + upper) / 2,
              -0.055,
              0.06,
              upper - lower,
              0.12,
              'lobby/door-mullion',
            )
            add(
              'frame',
              x,
              lower + (upper - lower) * 0.79,
              -0.05,
              glassWidth,
              0.07,
              0.12,
              'lobby/transom',
            )
          } else {
            add(
              'frame',
              x - pitch * 0.13,
              (lower + upper) / 2,
              -0.068,
              0.047,
              upper - lower,
              0.09,
              part + '/mullion',
            )
          }
        }
        for (let bay = 0; bay <= count; bay++) {
          const x = (bay - count / 2) * pitch
          add(
            'wall',
            x,
            level + p.floorHeight / 2,
            0.015,
            0.24,
            p.floorHeight,
            0.3,
            side + '/pier/' + bay,
          )
        }
      }
    }

    const lobbyWidth = Math.min(p.length * 0.34, 7.6)
    batches.add(
      'frame',
      [lobbyWidth, 0.22, 2.6],
      [0, p.floorHeight * 0.84, p.width / 2 + 1.05],
      'lobby/canopy',
    )
    batches.add(
      'base',
      [lobbyWidth + 0.5, 0.13, 2.8],
      [0, 0.065, p.width / 2 + 1.15],
      'lobby/apron',
    )
    for (const sign of [-1, 1]) {
      batches.add(
        'frame',
        [0.13, p.floorHeight * 0.84, 0.13],
        [sign * (lobbyWidth / 2 - 0.26), p.floorHeight * 0.42, p.width / 2 + 2.2],
        'lobby/column',
      )
    }
    batches.add(
      'roof',
      [p.length + 0.22, 0.25, p.width + 0.22],
      [0, height + 0.125, 0],
      'roof/deck',
    )
    for (const sign of [-1, 1]) {
      batches.add(
        'band',
        [p.length + 0.24, 0.45, 0.24],
        [0, height + 0.39, (sign * p.width) / 2],
        'roof/parapet',
      )
      batches.add(
        'band',
        [0.24, 0.45, p.width - 0.02],
        [(sign * p.length) / 2, height + 0.39, 0],
        'roof/parapet',
      )
    }
    if (p.rooftopEquipment) {
      const enclosureWidth = p.length * 0.23
      const x = -p.length * 0.16
      const z = -p.width * 0.18
      batches.add(
        'screen',
        [enclosureWidth, 1.34, p.width * 0.24],
        [x, height + 0.92, z],
        'roof/mechanical',
      )
      for (let slot = 0; slot < 7; slot++) {
        batches.add(
          'frame',
          [enclosureWidth * 0.82, 0.032, 0.055],
          [x, height + 0.51 + slot * 0.125, z + p.width * 0.122],
          'roof/louver/' + slot,
        )
      }
      batches.add(
        'roof',
        [enclosureWidth + 0.16, 0.12, p.width * 0.24 + 0.16],
        [x, height + 1.65, z],
        'roof/mechanical-cap',
      )
    }
    batches.flush()
    return { entrance: new Vector3(0, 0.13, p.width / 2), roof: new Vector3(0, height + 0.25, 0) }
  })
}
