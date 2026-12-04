import { CatmullRomCurve3, Mesh, TubeGeometry, Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const dcChargerParameters = defineParameters({
  width: {
    kind: 'number',
    label: 'Cabinet width',
    description: 'Width of the enclosure along X, excluding holsters and cables.',
    group: 'Dimensions',
    default: 0.65,
    min: 0.45,
    max: 0.9,
    step: 0.01,
    unit: 'm',
  },
  depth: {
    kind: 'number',
    label: 'Cabinet depth',
    description: 'Depth of the enclosure along Z.',
    group: 'Dimensions',
    default: 0.43,
    min: 0.3,
    max: 0.65,
    step: 0.01,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Charger height',
    description: 'Height from the mounting plate to the roof of the enclosure.',
    group: 'Dimensions',
    default: 1.95,
    min: 1.55,
    max: 2.35,
    step: 0.01,
    unit: 'm',
  },
  connectors: {
    kind: 'select',
    label: 'Charging connectors',
    description: 'One holstered cable on the right or a cable on each side.',
    group: 'Connectors',
    default: 'dual',
    options: ['single', 'dual'],
  },
  accentColor: {
    kind: 'color',
    label: 'Accent color',
    description: 'Finish of the upper cap and the front accent strip.',
    group: 'Finishes',
    default: '#648681',
  },
})

export type DcChargerOptions = OptionsOf<typeof dcChargerParameters>

/** Create a ground-mounted DC charger with its operating panel facing +Z. */
export function createDcCharger(options?: Partial<DcChargerOptions>, id?: string) {
  return generateDcCharger(options, id)
}

export function generateDcCharger(input?: unknown, id?: string) {
  const p = resolveParameters(dcChargerParameters, input)
  const base = 0.09
  const front = p.depth / 2
  const side = p.width / 2
  const screenY = p.height * 0.78
  const holsterY = p.height * 0.6
  const cableExit = p.height * 0.68
  return buildModel('dc-charger', id, p, (root, resources) => {
    const rubber = resources.own(createIndustrialMaterial('polymer', '#323c3c'))
    const boxes = new BoxBatches(root, resources, {
      frame: { material: resources.own(createIndustrialMaterial('paintedMetal', '#526666')) },
      face: { material: resources.own(createIndustrialMaterial('cladding', '#c3ccc5')) },
      accent: { material: resources.own(createIndustrialMaterial('paintedMetal', p.accentColor)) },
      dark: { material: rubber },
      screen: { material: resources.own(createIndustrialMaterial('glazing', '#435a62')) },
      trim: { material: resources.own(createIndustrialMaterial('galvanizedSteel', '#798887')) },
    })
    boxes.add('frame', [p.width + 0.12, base, p.depth + 0.11], [0, base / 2, 0], 'mount/baseplate')
    boxes.add(
      'frame',
      [p.width, p.height - base - 0.068, p.depth - 0.024],
      [0, (p.height + base - 0.068) / 2, -0.012],
      'enclosure/body',
    )
    boxes.add(
      'accent',
      [p.width + 0.027, 0.068, p.depth + 0.032],
      [0, p.height - 0.034, 0],
      'enclosure/cap',
    )
    const fasciaHeight = p.height - base - 0.19
    boxes.add(
      'face',
      [p.width - 0.058, fasciaHeight, 0.035],
      [0, base + 0.068 + fasciaHeight / 2, front - 0.0065],
      'front/fascia',
    )
    boxes.add(
      'accent',
      [0.065, fasciaHeight - 0.025, 0.009],
      [-side + 0.077, base + 0.068 + fasciaHeight / 2, front + 0.0155],
      'front/accent-strip',
    )
    const displayWidth = p.width * 0.56
    boxes.add(
      'dark',
      [displayWidth, 0.245, 0.047],
      [0.033, screenY, front + 0.032],
      'interface/bezel',
    )
    boxes.add(
      'screen',
      [displayWidth - 0.05, 0.138, 0.009],
      [0.033, screenY + 0.026, front + 0.06],
      'interface/display',
    )
    boxes.add(
      'trim',
      [0.062, 0.037, 0.007],
      [0.068, screenY - 0.078, front + 0.059],
      'interface/card-reader',
    )
    for (let index = 0; index < 5; index++) {
      boxes.add(
        'dark',
        [p.width * 0.55, 0.017, 0.008],
        [0.025, base + 0.16 + index * 0.034, front + 0.014],
        'cooling/intake/' + index,
      )
    }

    const sides = p.connectors === 'dual' ? (['right', 'left'] as const) : (['right'] as const)
    for (const name of sides) {
      const sign = name === 'left' ? -1 : 1
      const x = (offset: number) => sign * (side + offset)
      const part = 'connector/' + name
      boxes.add(
        'trim',
        [0.052, 0.084, 0.082],
        [x(0.026), cableExit, -p.depth * 0.26],
        part + '/strain-relief',
      )
      boxes.add(
        'accent',
        [0.074, 0.18, 0.091],
        [x(0.037), holsterY + 0.06, p.depth * 0.22],
        part + '/holster',
      )
      boxes.add(
        'dark',
        [0.071, 0.155, 0.068],
        [x(0.096), holsterY + 0.056, p.depth * 0.24],
        part + '/grip',
      )
      boxes.add(
        'trim',
        [0.085, 0.063, 0.078],
        [x(0.087), holsterY + 0.137, p.depth * 0.24],
        part + '/plug',
      )

      const path = new CatmullRomCurve3([
        new Vector3(x(0.05), cableExit, -p.depth * 0.26),
        new Vector3(x(0.205), cableExit - 0.15, -p.depth * 0.21),
        new Vector3(x(0.2), 0.39, -p.depth * 0.03),
        new Vector3(x(0.125), 0.28, p.depth * 0.2),
        new Vector3(x(0.088), 0.44, p.depth * 0.29),
        new Vector3(x(0.096), holsterY - 0.018, p.depth * 0.24),
      ])
      const cable = new Mesh(resources.own(new TubeGeometry(path, 28, 0.019, 8)), rubber)
      cable.name = part + '/cable'
      cable.userData.partId = cable.name
      cable.castShadow = cable.receiveShadow = true
      root.add(cable)
    }
    boxes.flush()
    return { interface: new Vector3(0.033, screenY, front + 0.0645) }
  })
}
