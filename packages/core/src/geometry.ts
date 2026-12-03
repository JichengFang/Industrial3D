import { Group, InstancedMesh, Material, Object3D, type Vector3Tuple } from 'three'
import type { ModelResources } from './resources.js'

/** Absorbs decimal rounding at dimension boundaries in meters. */
export const dimensionTolerance = 1e-9

type Box = { size: Vector3Tuple; position: Vector3Tuple; rotation?: Vector3Tuple; id?: string }

export interface BoxStyle {
  material: Material
  castShadow?: boolean
  receiveShadow?: boolean
}

/** Accumulate primitive transforms by finish, with semantic IDs for instance picking. */
export class BoxBatches {
  private readonly groups = new Map<string, { style: BoxStyle; boxes: Box[] }>()

  constructor(
    private readonly root: Group,
    private readonly resources: ModelResources,
    styles: Record<string, BoxStyle>,
  ) {
    for (const [name, style] of Object.entries(styles)) this.groups.set(name, { style, boxes: [] })
  }

  add(
    finish: string,
    size: Vector3Tuple,
    position: Vector3Tuple,
    id?: string,
    rotation?: Vector3Tuple,
  ) {
    if (size.some((axis) => axis <= 0)) return
    const group = this.groups.get(finish)
    if (!group) throw new Error('Unknown box finish: ' + finish)
    group.boxes.push({ size, position, rotation, id })
  }

  flush(): Record<string, InstancedMesh> {
    const result: Record<string, InstancedMesh> = {}
    const dummy = new Object3D()
    for (const [name, { style, boxes }] of this.groups) {
      if (!boxes.length) continue
      const mesh = this.resources.own(
        new InstancedMesh(this.resources.box(), style.material, boxes.length),
      )
      mesh.name = name
      mesh.castShadow = style.castShadow ?? true
      mesh.receiveShadow = style.receiveShadow ?? true
      mesh.userData.partIds = boxes.map((box) => box.id ?? null)
      boxes.forEach(({ size, position, rotation }, index) => {
        dummy.position.fromArray(position)
        dummy.scale.fromArray(size)
        dummy.rotation.set(...(rotation ?? [0, 0, 0]))
        dummy.updateMatrix()
        mesh.setMatrixAt(index, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      this.root.add(mesh)
      result[name] = mesh
    }
    return result
  }
}
