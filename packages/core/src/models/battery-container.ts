import { Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const batteryContainerParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Container length',
    description: 'Length of the enclosure along X.',
    group: 'Dimensions',
    default: 6.06,
    min: 4.5,
    max: 9,
    step: 0.01,
    unit: 'm',
  },
  depth: {
    kind: 'number',
    label: 'Container depth',
    description: 'Depth of the enclosure along Z.',
    group: 'Dimensions',
    default: 2.44,
    min: 2,
    max: 3.2,
    step: 0.01,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Container height',
    description: 'Height from the skid mounting plane to the roof rails.',
    group: 'Dimensions',
    default: 2.89,
    min: 2.4,
    max: 3.5,
    step: 0.01,
    unit: 'm',
  },
  rackDoors: {
    kind: 'number',
    label: 'Service doors',
    description: 'Number of battery rack access doors along +Z.',
    group: 'Openings',
    default: 4,
    min: 3,
    max: 6,
    step: 1,
    integer: true,
  },
  doorColor: {
    kind: 'color',
    label: 'Door color',
    description: 'Finish of the rack access doors.',
    group: 'Finishes',
    default: '#c1c9bd',
  },
})

export type BatteryContainerOptions = OptionsOf<typeof batteryContainerParameters>

/** Create a battery enclosure with a ground-centered skid and an end cooling module. */
export function createBatteryContainer(options?: Partial<BatteryContainerOptions>, id?: string) {
  return generateBatteryContainer(options, id)
}

export function generateBatteryContainer(input?: unknown, id?: string) {
  const p = resolveParameters(batteryContainerParameters, input)
  const rail = 0.15
  const front = p.depth / 2
  const halfLength = p.length / 2
  const bodyHeight = p.height - rail * 2
  const doorSpan = p.length - 2 * rail - 0.12
  const pitch = doorSpan / p.rackDoors
  return buildModel('battery-container', id, p, (root, resources) => {
    const boxes = new BoxBatches(root, resources, {
      frame: { material: resources.own(createIndustrialMaterial('paintedMetal', '#667674')) },
      shell: { material: resources.own(createIndustrialMaterial('cladding', '#a6b4ad')) },
      door: { material: resources.own(createIndustrialMaterial('cladding', p.doorColor)) },
      hardware: { material: resources.own(createIndustrialMaterial('galvanizedSteel', '#677572')) },
      dark: { material: resources.own(createIndustrialMaterial('polymer', '#3d4948')) },
      marker: { material: resources.own(createIndustrialMaterial('paintedMetal', '#b59056')) },
    })
    boxes.add(
      'shell',
      [p.length - 0.08, bodyHeight, p.depth - 0.08],
      [0, p.height / 2, 0],
      'shell/body',
    )
    boxes.add(
      'shell',
      [p.length - 0.15, 0.045, p.depth - 0.15],
      [0, p.height - 0.062, 0],
      'roof/deck',
    )
    for (const [end, xSign] of [
      ['west', -1],
      ['east', 1],
    ] as const) {
      for (const [side, zSign] of [
        ['rear', -1],
        ['front', 1],
      ] as const) {
        const x = xSign * (halfLength - rail / 2)
        const z = zSign * (front - rail / 2)
        boxes.add(
          'frame',
          [rail, bodyHeight, rail],
          [x, p.height / 2, z],
          'frame/' + end + '/' + side + '/post',
        )
        boxes.add(
          'hardware',
          [rail + 0.024, rail, rail + 0.024],
          [x, rail / 2, z],
          'frame/' + end + '/' + side + '/foot',
        )
        boxes.add(
          'hardware',
          [rail + 0.024, rail, rail + 0.024],
          [x, p.height - rail / 2, z],
          'frame/' + end + '/' + side + '/casting',
        )
      }
      for (const [position, y] of [
        ['bottom', rail / 2],
        ['top', p.height - rail / 2],
      ] as const) {
        boxes.add(
          'frame',
          [rail, rail, p.depth - 2 * rail - 0.025],
          [xSign * (halfLength - rail / 2), y, 0],
          'frame/' + end + '/' + position,
        )
      }
    }
    for (const [side, zSign] of [
      ['rear', -1],
      ['front', 1],
    ] as const) {
      for (const [position, y] of [
        ['bottom', rail / 2],
        ['top', p.height - rail / 2],
      ] as const) {
        boxes.add(
          'frame',
          [p.length - 2 * rail - 0.025, rail, rail],
          [0, y, zSign * (front - rail / 2)],
          'frame/' + side + '/' + position,
        )
      }
    }
    const rearRibs = Math.ceil((p.length - 0.4) / 0.24)
    for (let index = 0; index < rearRibs; index++) {
      const x = ((index + 0.5) / rearRibs - 0.5) * (p.length - 0.4)
      boxes.add(
        'frame',
        [0.062, bodyHeight - 0.1, 0.045],
        [x, p.height / 2, -front + 0.031],
        'shell/rear/rib/' + index,
      )
    }

    const doorHeight = bodyHeight - 0.16
    for (let index = 0; index < p.rackDoors; index++) {
      const x = (index + 0.5) * pitch - doorSpan / 2
      const part = 'rack/' + index
      boxes.add(
        'dark',
        [pitch - 0.029, doorHeight, 0.033],
        [x, p.height / 2, front - 0.025],
        part + '/seal',
      )
      boxes.add(
        'door',
        [pitch - 0.063, doorHeight - 0.036, 0.05],
        [x, p.height / 2, front + 0.0165],
        part + '/door',
      )
      for (const [hinge, fraction] of [-0.36, 0.02, 0.36].entries()) {
        boxes.add(
          'hardware',
          [0.05, 0.1, 0.041],
          [x - pitch / 2 + 0.059, p.height / 2 + doorHeight * fraction, front + 0.041],
          part + '/hinge/' + hinge,
        )
      }
      boxes.add(
        'dark',
        [0.052, 0.17, 0.029],
        [x + pitch / 2 - 0.11, p.height / 2 - 0.17, front + 0.056],
        part + '/latch',
      )
      boxes.add(
        'marker',
        [0.12, 0.055, 0.009],
        [x, p.height / 2 + doorHeight * 0.37, front + 0.046],
        part + '/label-plate',
      )
    }

    const coolerHeight = bodyHeight - 0.39
    const coolerWidth = p.depth * 0.73
    boxes.add(
      'frame',
      [0.16, coolerHeight, coolerWidth],
      [halfLength + 0.03, p.height / 2, 0],
      'cooling/housing',
    )
    for (const [index, z] of [-coolerWidth * 0.245, coolerWidth * 0.245].entries()) {
      const grilleWidth = coolerWidth * 0.415
      const grilleHeight = coolerHeight * 0.71
      boxes.add(
        'dark',
        [0.025, grilleHeight, grilleWidth],
        [halfLength + 0.1225, p.height / 2 + 0.045, z],
        'cooling/grille/' + index,
      )
      for (let slat = 0; slat < 12; slat++) {
        const y = p.height / 2 + 0.045 + ((slat + 0.5) / 12 - 0.5) * grilleHeight
        boxes.add(
          'hardware',
          [0.024, 0.033, grilleWidth - 0.035],
          [halfLength + 0.142, y, z],
          'cooling/grille/' + index + '/slat/' + slat,
        )
      }
    }
    boxes.flush()
    return {
      service: new Vector3(0, 0, front),
      cooling: new Vector3(halfLength + 0.154, p.height / 2, 0),
    }
  })
}
