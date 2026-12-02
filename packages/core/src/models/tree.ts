import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  Object3D,
  Vector3,
} from 'three'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const treeParameters = defineParameters({
  height: {
    kind: 'number',
    label: 'Tree height',
    description: 'Height from the trunk foot to the top of the crown.',
    group: 'Dimensions',
    default: 6.2,
    min: 2,
    max: 16,
    step: 0.1,
    unit: 'm',
  },
  crownWidth: {
    kind: 'number',
    label: 'Crown diameter',
    description: 'Maximum target spread of the crown across XZ.',
    group: 'Dimensions',
    default: 4.3,
    min: 1.1,
    max: 10,
    step: 0.1,
    unit: 'm',
  },
  habit: {
    kind: 'select',
    label: 'Growth form',
    description: 'Rounded deciduous crown or upright conifer.',
    group: 'Landscape',
    default: 'deciduous',
    options: ['deciduous', 'conifer'],
  },
  leafColor: {
    kind: 'color',
    label: 'Foliage color',
    description: 'Base foliage color. The model adds deterministic tone variation.',
    group: 'Finishes',
    default: '#72806b',
  },
  trunkColor: {
    kind: 'color',
    label: 'Bark color',
    description: 'Base color of the trunk and visible branches.',
    group: 'Finishes',
    default: '#777064',
  },
  seed: {
    kind: 'number',
    label: 'Variant seed',
    description: 'Deterministically varies foliage placement and color.',
    group: 'Landscape',
    default: 17,
    min: 0,
    max: 65535,
    step: 1,
    integer: true,
  },
})

export type TreeOptions = OptionsOf<typeof treeParameters>

/** Create asset-free vegetation with its trunk foot at the origin. */
export function createTree(options?: Partial<TreeOptions>, id?: string) {
  return generateTree(options, id)
}

export function generateTree(input?: unknown, id?: string) {
  const p = resolveParameters(treeParameters, input)
  const conifer = p.habit === 'conifer'
  return buildModel('tree', id, p, (root, resources) => {
    const trunkHeight = p.height * (conifer ? 0.78 : 0.59)
    const trunkRadius = p.height * (conifer ? 0.025 : 0.038)
    const bark = resources.own(createIndustrialMaterial('bark', p.trunkColor))
    const stem = resources.own(
      new CylinderGeometry(trunkRadius * 0.54, trunkRadius, trunkHeight, 9),
    )
    const trunk = new Mesh(stem, bark)
    trunk.name = 'trunk'
    trunk.userData.partId = 'trunk'
    trunk.position.y = trunkHeight / 2
    trunk.castShadow = true
    trunk.receiveShadow = true
    root.add(trunk)
    const foliage = resources.own(createIndustrialMaterial('foliage', p.leafColor))
    foliage.flatShading = true
    const leaves = resources.own(
      conifer ? new ConeGeometry(1, 2, 13, 3) : new IcosahedronGeometry(1, 2),
    )
    if (conifer) {
      const positions = leaves.attributes.position
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i)
        const z = positions.getZ(i)
        const angle = Math.atan2(z, x)
        const spread = 0.94 + 0.065 * Math.sin(angle * 5) + 0.025 * Math.cos(angle * 3)
        positions.setX(i, x * spread)
        positions.setZ(i, z * spread)
      }
      leaves.computeVertexNormals()
    }
    // Normalize the crown shape once, so both growth forms meet the advertised height.
    leaves.computeBoundingBox()
    const upper = leaves.boundingBox!.max.y
    leaves.scale(1, 1 / upper, 1)
    const count = conifer ? 5 : 8
    const crown = resources.own(new InstancedMesh(leaves, foliage, count))
    crown.name = 'crown'
    crown.userData.partIds = Array.from({ length: count }, (_, index) => 'crown/' + index)
    crown.castShadow = true
    crown.receiveShadow = true
    const transform = new Object3D()
    const shade = new Color()
    let state = p.seed + 1
    const random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 4294967296
    }

    if (!conifer) {
      const branchGeometry = resources.own(new CylinderGeometry(0.38, 1, 1, 7))
      const branches = resources.own(new InstancedMesh(branchGeometry, bark, 4))
      branches.name = 'branches'
      branches.userData.partIds = ['branch/0', 'branch/1', 'branch/2', 'branch/3']
      branches.castShadow = true
      const up = new Vector3(0, 1, 0)
      const start = new Vector3()
      const end = new Vector3()
      const axis = new Vector3()
      for (let i = 0; i < branches.count; i++) {
        const angle = p.seed * 0.14 + (i * Math.PI) / 2
        start.set(0, p.height * (0.34 + i * 0.023), 0)
        end.set(
          Math.cos(angle) * p.crownWidth * 0.21,
          p.height * (0.57 + i * 0.014),
          Math.sin(angle) * p.crownWidth * 0.21,
        )
        axis.subVectors(end, start)
        transform.scale.set(trunkRadius * 0.58, axis.length(), trunkRadius * 0.58)
        transform.position.copy(start).lerp(end, 0.5)
        transform.quaternion.setFromUnitVectors(up, axis.normalize())
        transform.updateMatrix()
        branches.setMatrixAt(i, transform.matrix)
      }
      branches.instanceMatrix.needsUpdate = true
      root.add(branches)
    }

    for (let i = 0; i < count; i++) {
      const angle = i * 2.399963 + random() * 0.27
      if (conifer) {
        const height = p.height * (0.3 - i * 0.018)
        const width = p.crownWidth * (0.5 - i * 0.076)
        const top = p.height * (0.61 + i * 0.0975)
        transform.scale.set(width, height / 2, width)
        transform.position.set(0, top - height / 2, 0)
      } else if (i === 0) {
        transform.scale.set(p.crownWidth * 0.33, p.height * 0.205, p.crownWidth * 0.32)
        transform.position.set(0, p.height * 0.795, 0)
      } else {
        const offset = p.crownWidth * (0.13 + random() * 0.1)
        transform.scale.set(
          p.crownWidth * 0.258,
          p.height * (0.135 + random() * 0.065),
          p.crownWidth * 0.254,
        )
        transform.position.set(
          Math.cos(angle) * offset,
          p.height * (0.59 + random() * 0.15),
          Math.sin(angle) * offset,
        )
      }
      transform.rotation.set(0, angle, 0)
      transform.updateMatrix()
      crown.setMatrixAt(i, transform.matrix)
      shade.setScalar(0.72 + random() * 0.28)
      crown.setColorAt(i, shade)
    }
    crown.instanceMatrix.needsUpdate = true
    if (crown.instanceColor) crown.instanceColor.needsUpdate = true
    crown.computeBoundingBox()
    crown.computeBoundingSphere()
    root.add(crown)
    return { top: new Vector3(0, p.height, 0) }
  })
}
