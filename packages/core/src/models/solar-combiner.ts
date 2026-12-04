import { CylinderGeometry, InstancedMesh, Matrix4, Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const solarCombinerParameters = defineParameters({
  width: {
    kind: 'number',
    label: 'Enclosure width',
    description: 'Cabinet width along X.',
    group: 'Dimensions',
    default: 0.56,
    min: 0.4,
    max: 0.95,
    step: 0.01,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Enclosure height',
    description: 'Cabinet height along Y, excluding cable glands.',
    group: 'Dimensions',
    default: 0.71,
    min: 0.48,
    max: 1.05,
    step: 0.01,
    unit: 'm',
  },
  depth: {
    kind: 'number',
    label: 'Enclosure depth',
    description: 'Cabinet depth along Z, excluding the bracket and handle.',
    group: 'Dimensions',
    default: 0.24,
    min: 0.18,
    max: 0.36,
    step: 0.01,
    unit: 'm',
  },
  stringInputs: {
    kind: 'number',
    label: 'String inlets',
    description: 'Number of underside input cable glands.',
    group: 'Connectors',
    default: 6,
    min: 2,
    max: 12,
    step: 1,
    integer: true,
  },
  doorColor: {
    kind: 'color',
    label: 'Door color',
    description: 'Finish of the hinged enclosure door.',
    group: 'Finishes',
    default: '#b3bbb0',
  },
})

export type SolarCombinerOptions = OptionsOf<typeof solarCombinerParameters>

/** Create a DC combiner box with the center of its wall mounting plane at the origin. */
export function createSolarCombiner(options?: Partial<SolarCombinerOptions>, id?: string) {
  return generateSolarCombiner(options, id)
}

export function generateSolarCombiner(input?: unknown, id?: string) {
  const p = resolveParameters(solarCombinerParameters, input)
  const back = 0.036
  const front = back + p.depth
  const bottom = -p.height / 2
  const edge = p.width / 2
  return buildModel('solar-combiner', id, p, (root, resources) => {
    const rubber = resources.own(createIndustrialMaterial('polymer', '#343c3a'))
    const boxes = new BoxBatches(root, resources, {
      bracket: { material: resources.own(createIndustrialMaterial('galvanizedSteel')) },
      shell: { material: resources.own(createIndustrialMaterial('fiberCement', '#75817a')) },
      door: { material: resources.own(createIndustrialMaterial('paintedMetal', p.doorColor)) },
      black: { material: rubber },
      amber: { material: resources.own(createIndustrialMaterial('paintedMetal', '#b3975b')) },
    })
    for (const [index, side] of [-1, 1].entries()) {
      boxes.add(
        'bracket',
        [p.width * 0.86, 0.068, back],
        [0, side * p.height * 0.39, back / 2],
        'mount/rail/' + index,
      )
      boxes.add(
        'bracket',
        [0.03, 0.075, 0.04],
        [-edge + 0.016, side * p.height * 0.31, front - 0.04],
        'door/hinge/' + index,
      )
    }
    boxes.add(
      'shell',
      [p.width, p.height, p.depth - 0.035],
      [0, 0, (back + front - 0.035) / 2],
      'enclosure/shell',
    )
    boxes.add(
      'black',
      [p.width - 0.016, p.height - 0.014, 0.012],
      [0, 0, front - 0.029],
      'door/gasket',
    )
    boxes.add(
      'door',
      [p.width - 0.033, p.height - 0.032, 0.023],
      [0, 0, front - 0.0115],
      'door/leaf',
    )
    boxes.add(
      'shell',
      [p.width - 0.072, 0.026, 0.016],
      [0, p.height / 2 - 0.047, front + 0.008],
      'door/drip-rail',
    )
    boxes.add('black', [0.038, 0.092, 0.022], [edge - 0.057, -0.018, front + 0.011], 'door/handle')
    boxes.add(
      'amber',
      [0.098, 0.063, 0.003],
      [-edge * 0.38, p.height * 0.22, front + 0.0015],
      'door/warning-plate',
    )
    boxes.add(
      'black',
      [0.048, 0.005, 0.003],
      [-edge * 0.38, p.height * 0.22, front + 0.0045],
      'door/warning-plate/stripe',
    )
    boxes.add(
      'bracket',
      [p.width - 0.044, 0.016, p.depth * 0.77],
      [0, bottom - 0.008, back + p.depth * 0.49],
      'glands/plate',
    )
    boxes.flush()

    const gland = resources.own(new CylinderGeometry(0.019, 0.015, 0.038, 6))
    const ports = resources.own(new InstancedMesh(gland, rubber, p.stringInputs + 2))
    const transform = new Matrix4()
    for (let index = 0; index < p.stringInputs; index++) {
      const column = Math.floor(index / 2)
      const x = (-0.36 + (column / Math.max(1, Math.ceil(p.stringInputs / 2) - 1)) * 0.53) * p.width
      const z = back + p.depth * (0.34 + (index % 2) * 0.32)
      ports.setMatrixAt(index, transform.makeTranslation(x, bottom - 0.035, z))
    }
    for (let index = 0; index < 2; index++) {
      const z = back + p.depth * (0.32 + index * 0.36)
      ports.setMatrixAt(
        p.stringInputs + index,
        transform.makeScale(1.35, 1.25, 1.35).setPosition(p.width * 0.36, bottom - 0.039, z),
      )
    }
    ports.name = 'cable-glands'
    ports.userData.partIds = [
      ...Array.from({ length: p.stringInputs }, (_, index) => 'glands/input/' + index),
      'glands/output/0',
      'glands/output/1',
    ]
    ports.instanceMatrix.needsUpdate = true
    ports.castShadow = ports.receiveShadow = true
    ports.computeBoundingBox()
    ports.computeBoundingSphere()
    root.add(ports)
    return { mounting: new Vector3() }
  })
}
