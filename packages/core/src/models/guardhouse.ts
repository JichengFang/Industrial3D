import { Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const guardhouseParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Length',
    description: 'Base length along the +Z facade.',
    group: 'Dimensions',
    default: 4.8,
    min: 3.2,
    max: 7,
    step: 0.1,
    unit: 'm',
  },
  width: {
    kind: 'number',
    label: 'Depth',
    description: 'Base depth along Z.',
    group: 'Dimensions',
    default: 3.4,
    min: 2.5,
    max: 5,
    step: 0.1,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Eave height',
    description: 'Height from grade to the underside of the roof.',
    group: 'Dimensions',
    default: 2.75,
    min: 2.5,
    max: 3.5,
    step: 0.05,
    unit: 'm',
  },
  frontCanopy: {
    kind: 'boolean',
    label: 'Front canopy',
    description: 'Extends the roof forward to shelter the service window and entrance.',
    group: 'Roof',
    default: true,
  },
  wallColor: {
    kind: 'color',
    label: 'Wall color',
    description: 'Finish of the insulated wall panels.',
    group: 'Finishes',
    default: '#aeb6ad',
  },
  roofColor: {
    kind: 'color',
    label: 'Roof color',
    description: 'Finish of the folded roof and its fascia.',
    group: 'Finishes',
    default: '#546665',
  },
})

export type GuardhouseOptions = OptionsOf<typeof guardhouseParameters>

/** Create a ground-centered gatehouse with a +Z service window and entrance. */
export function createGuardhouse(options?: Partial<GuardhouseOptions>, id?: string) {
  return generateGuardhouse(options, id)
}

export function generateGuardhouse(input?: unknown, id?: string) {
  const p = resolveParameters(guardhouseParameters, input)
  const halfLength = p.length / 2
  const halfDepth = p.width / 2
  const baseTop = 0.14
  const wallThickness = 0.14
  const wallHeight = p.height - baseTop
  const wallCenter = baseTop + wallHeight / 2
  const sill = 1.04
  const windowTop = p.height - 0.24
  const windowHeight = windowTop - sill
  const windowY = (sill + windowTop) / 2
  const windowLeft = -halfLength + 0.2
  const windowRight = halfLength - 1.32
  const windowX = (windowLeft + windowRight) / 2
  const windowWidth = windowRight - windowLeft
  const doorLeft = halfLength - 1.1
  const doorRight = halfLength - 0.2
  const doorX = (doorLeft + doorRight) / 2
  const doorTop = 2.23
  const sideOpening = p.width * 0.64
  const sidePier = (p.width - sideOpening) / 2 - wallThickness
  const frontOverhang = p.frontCanopy ? 0.82 : 0.21

  return buildModel('guardhouse', id, p, (root, resources) => {
    const batches = new BoxBatches(root, resources, {
      concrete: { material: resources.own(createIndustrialMaterial('concrete', '#999991')) },
      wall: { material: resources.own(createIndustrialMaterial('fiberCement', p.wallColor)) },
      glass: { material: resources.own(createIndustrialMaterial('glazing', '#526c73')) },
      frame: { material: resources.own(createIndustrialMaterial('paintedMetal', '#3c4748')) },
      door: { material: resources.own(createIndustrialMaterial('paintedMetal', '#697973')) },
      roof: { material: resources.own(createIndustrialMaterial('roof', p.roofColor)) },
    })
    batches.add('concrete', [p.length, baseTop, p.width], [0, baseTop / 2, 0], 'foundation')
    const frontZ = halfDepth - wallThickness / 2
    const sideX = halfLength - wallThickness / 2
    const sideSpan = p.width - 2 * wallThickness
    batches.add(
      'wall',
      [p.length, wallHeight, wallThickness],
      [0, wallCenter, -frontZ],
      'rear/wall',
    )
    batches.add('wall', [wallThickness, wallHeight, sideSpan], [-sideX, wallCenter, 0], 'west/wall')

    const frontPanel = (left: number, right: number, low: number, high: number, part: string) => {
      batches.add(
        'wall',
        [right - left, high - low, wallThickness],
        [(left + right) / 2, (low + high) / 2, frontZ],
        part,
      )
    }
    frontPanel(-halfLength, windowLeft, baseTop, p.height, 'front/west-pier')
    frontPanel(windowRight, doorLeft, baseTop, p.height, 'front/center-pier')
    frontPanel(doorRight, halfLength, baseTop, p.height, 'front/east-pier')
    frontPanel(windowLeft, windowRight, baseTop, sill, 'front/window-spandrel')
    frontPanel(windowLeft, windowRight, windowTop, p.height, 'front/window-head')
    frontPanel(doorLeft, doorRight, doorTop, p.height, 'front/door-head')
    batches.add(
      'wall',
      [wallThickness, sill - baseTop, sideOpening],
      [sideX, (sill + baseTop) / 2, 0],
      'east/window-spandrel',
    )
    batches.add(
      'wall',
      [wallThickness, p.height - windowTop, sideOpening],
      [sideX, (p.height + windowTop) / 2, 0],
      'east/window-head',
    )
    for (const [side, sign] of [
      ['front', 1],
      ['rear', -1],
    ] as const) {
      batches.add(
        'wall',
        [wallThickness, wallHeight, sidePier],
        [sideX, wallCenter, (sign * (sideOpening + sidePier)) / 2],
        'east/' + side + '-pier',
      )
    }

    batches.add(
      'glass',
      [windowWidth, windowHeight, 0.045],
      [windowX, windowY, frontZ],
      'front/service-glass',
    )
    batches.add('glass', [0.045, windowHeight, sideOpening], [sideX, windowY, 0], 'east/glass')
    for (const [edge, y] of [
      ['sill', sill],
      ['head', windowTop],
    ] as const) {
      batches.add(
        'frame',
        [windowWidth + 0.06, 0.06, 0.18],
        [windowX, y, frontZ],
        'front/window-' + edge,
      )
      batches.add('frame', [0.18, 0.06, sideOpening + 0.06], [sideX, y, 0], 'east/window-' + edge)
    }
    for (const [index, fraction] of [0, 0.5, 1].entries()) {
      batches.add(
        'frame',
        [0.055, windowHeight - 0.06, 0.11],
        [windowLeft + fraction * windowWidth, windowY, frontZ + 0.02],
        'front/window-mullion/' + index,
      )
      batches.add(
        'frame',
        [0.11, windowHeight - 0.06, 0.055],
        [sideX + 0.02, windowY, (fraction - 0.5) * sideOpening],
        'east/window-mullion/' + index,
      )
    }

    batches.add(
      'frame',
      [doorRight - doorLeft, doorTop - baseTop, 0.1],
      [doorX, (doorTop + baseTop) / 2, frontZ],
      'entrance/frame',
    )
    batches.add(
      'door',
      [0.81, doorTop - baseTop - 0.055, 0.05],
      [doorX, (doorTop + baseTop - 0.055) / 2, frontZ + 0.061],
      'entrance/leaf',
    )
    batches.add(
      'glass',
      [0.44, 0.54, 0.025],
      [doorX, 1.73, frontZ + 0.093],
      'entrance/vision-panel',
    )
    batches.add(
      'frame',
      [0.13, 0.035, 0.045],
      [doorX - 0.26, 1.04, frontZ + 0.106],
      'entrance/handle',
    )
    batches.add(
      'frame',
      [0.72, 0.045, 0.22],
      [windowX, sill + 0.05, halfDepth + 0.065],
      'front/service-counter',
    )

    const roofDepth = p.width + frontOverhang + 0.21
    const roofZ = (frontOverhang - 0.21) / 2
    batches.add(
      'roof',
      [p.length + 0.42, 0.185, roofDepth],
      [0, p.height + 0.0925, roofZ],
      'roof/fascia',
    )
    batches.add(
      'roof',
      [p.length + 0.34, 0.025, roofDepth - 0.08],
      [0, p.height + 0.1975, roofZ],
      'roof/skin',
    )
    batches.flush()
    return {
      entrance: new Vector3(doorX, baseTop, halfDepth),
      serviceWindow: new Vector3(windowX, sill, halfDepth),
    }
  })
}
