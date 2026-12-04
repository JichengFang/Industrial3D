import {
  CylinderGeometry,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  Shape,
  Vector3,
} from 'three'
import { BoxBatches } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const solarInverterParameters = defineParameters({
  width: {
    kind: 'number',
    label: 'Enclosure width',
    description: 'Overall enclosure width along X.',
    group: 'Dimensions',
    default: 0.76,
    min: 0.55,
    max: 1.2,
    step: 0.01,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Enclosure height',
    description: 'Overall enclosure height along Y, excluding the underside connectors.',
    group: 'Dimensions',
    default: 0.58,
    min: 0.42,
    max: 0.9,
    step: 0.01,
    unit: 'm',
  },
  depth: {
    kind: 'number',
    label: 'Enclosure depth',
    description: 'Depth along Z, excluding the mounting assembly and face details.',
    group: 'Dimensions',
    default: 0.24,
    min: 0.18,
    max: 0.38,
    step: 0.01,
    unit: 'm',
  },
  dcInputs: {
    kind: 'number',
    label: 'DC input pairs',
    description: 'Number of visible connector pairs on the underside.',
    group: 'Connectors',
    default: 6,
    min: 2,
    max: 8,
    step: 1,
    integer: true,
  },
  coverColor: {
    kind: 'color',
    label: 'Cover color',
    description: 'Powder-coated finish on the upper enclosure cover.',
    group: 'Finishes',
    default: '#d6d9cf',
  },
})

export type SolarInverterOptions = OptionsOf<typeof solarInverterParameters>

/** Create a string inverter with its mounting plane at Z = 0 and its face toward +Z. */
export function createSolarInverter(options?: Partial<SolarInverterOptions>, id?: string) {
  return generateSolarInverter(options, id)
}

export function generateSolarInverter(input?: unknown, id?: string) {
  const p = resolveParameters(solarInverterParameters, input)
  const rear = 0.072
  const face = rear + p.depth
  const bottom = -p.height / 2
  const lidThickness = 0.04
  const lowerHeight = p.height * 0.23
  const coverBottom = bottom + lowerHeight + 0.008
  const coverTop = p.height / 2
  const halfWidth = p.width / 2
  const clip = 0.025

  return buildModel('solar-inverter', id, p, (root, resources) => {
    const dark = resources.own(createIndustrialMaterial('polymer', '#333d40'))
    const boxes = new BoxBatches(root, resources, {
      steel: { material: resources.own(createIndustrialMaterial('galvanizedSteel', '#7d8987')) },
      fins: { material: resources.own(createIndustrialMaterial('aluminum', '#8a9591')) },
      case: { material: resources.own(createIndustrialMaterial('paintedMetal', '#586565')) },
      seal: { material: dark },
      lens: { material: resources.own(createIndustrialMaterial('glazing', '#769688')) },
    })
    for (const [index, side] of [-1, 1].entries()) {
      const y = side * p.height * 0.33
      boxes.add('steel', [p.width * 0.74, 0.065, 0.024], [0, y, 0.012], 'mount/rail/' + index)
      const x = side * p.width * 0.36
      boxes.add('steel', [0.04, p.height * 0.82, 0.048], [x, 0, 0.048], 'mount/upright/' + index)
    }
    for (let index = 0; index < 12; index++) {
      const x = (index / 11 - 0.5) * p.width * 0.59
      boxes.add('fins', [0.014, p.height * 0.9, 0.048], [x, 0, 0.048], 'cooling/fin/' + index)
    }
    boxes.add(
      'case',
      [p.width - 0.028, p.height, p.depth - lidThickness],
      [0, 0, (rear + face - lidThickness) / 2],
      'enclosure/body',
    )
    boxes.add(
      'case',
      [p.width - 0.016, lowerHeight, lidThickness - 0.006],
      [0, bottom + lowerHeight / 2, face - lidThickness / 2 - 0.003],
      'service/cover',
    )
    for (const [index, side] of [-1, 1].entries()) {
      boxes.add(
        'steel',
        [0.022, 0.022, 0.004],
        [side * (halfWidth - 0.05), bottom + lowerHeight / 2, face - 0.004],
        'service/fastener/' + index,
      )
      for (let slot = 0; slot < 5; slot++) {
        boxes.add(
          'seal',
          [0.004, 0.008, p.depth * 0.34],
          [side * (halfWidth - 0.014), p.height * 0.19 - slot * 0.018, rear + p.depth * 0.28],
          'cooling/side-vent/' + index + '/' + slot,
        )
      }
    }
    const panelY = coverBottom + (coverTop - coverBottom) * 0.25
    boxes.add('seal', [0.134, 0.046, 0.008], [0, panelY, face + 0.002], 'status/bezel')
    for (const [index, side] of [-1, 0, 1].entries()) {
      boxes.add(
        'lens',
        [0.017, 0.012, 0.004],
        [side * 0.034, panelY, face + 0.006],
        'status/lens/' + index,
      )
    }
    boxes.flush()

    const lid = new Shape()
    lid.moveTo(-halfWidth + clip, coverBottom)
    lid.lineTo(halfWidth - clip, coverBottom)
    lid.lineTo(halfWidth, coverBottom + clip)
    lid.lineTo(halfWidth, coverTop - clip)
    lid.lineTo(halfWidth - clip, coverTop)
    lid.lineTo(-halfWidth + clip, coverTop)
    lid.lineTo(-halfWidth, coverTop - clip)
    lid.lineTo(-halfWidth, coverBottom + clip)
    lid.closePath()
    const cover = new Mesh(
      resources.own(new ExtrudeGeometry(lid, { depth: lidThickness, bevelEnabled: false })),
      resources.own(createIndustrialMaterial('cladding', p.coverColor)),
    )
    cover.name = 'enclosure/cover'
    cover.userData.partId = cover.name
    cover.position.z = face - lidThickness
    cover.castShadow = cover.receiveShadow = true
    root.add(cover)

    const connector = resources.own(new CylinderGeometry(0.017, 0.013, 0.05, 10))
    const ports = resources.own(new InstancedMesh(connector, dark, p.dcInputs * 2 + 1))
    ports.name = 'connectors'
    const partIds: string[] = []
    const matrix = new Matrix4()
    for (let index = 0; index < p.dcInputs; index++) {
      const x = ((index / (p.dcInputs - 1)) * 0.53 - 0.4) * p.width
      for (const [row, polarity] of ['positive', 'negative'].entries()) {
        const z = rear + p.depth * (0.29 + row * 0.34)
        ports.setMatrixAt(partIds.length, matrix.makeTranslation(x, bottom - 0.025, z))
        partIds.push('connectors/dc/' + index + '/' + polarity)
      }
    }
    matrix
      .makeScale(1.7, 1.22, 1.7)
      .setPosition(p.width * 0.35, bottom - 0.03, rear + p.depth * 0.46)
    ports.setMatrixAt(partIds.length, matrix)
    partIds.push('connectors/ac')
    ports.userData.partIds = partIds
    ports.instanceMatrix.needsUpdate = true
    ports.castShadow = ports.receiveShadow = true
    ports.computeBoundingBox()
    ports.computeBoundingSphere()
    root.add(ports)

    return { mounting: new Vector3() }
  })
}
