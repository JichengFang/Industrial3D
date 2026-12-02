import { InstancedMesh, Mesh, Object3D, Vector3 } from 'three'
import {
  buildModel,
  createFence,
  createIndustrialMaterial,
  createOffice,
  createRoad,
  createTree,
  createWarehouse,
  defineParameters,
  resolveParameters,
  type Model,
  type ModelGenerator,
} from '@industrial3d/core'

const campusParameters = defineParameters({
  perimeter: {
    kind: 'boolean',
    label: 'Perimeter fence',
    description: 'Show the gated enclosure along the south and west edges.',
    group: 'Site',
    default: true,
  },
  landscaping: {
    kind: 'boolean',
    label: 'Landscaping',
    description: 'Plant the verges with a mix of deciduous trees and conifers.',
    group: 'Site',
    default: true,
  },
})

/** A fictional campus that composes the five new model generators with standard Three.js transforms. */
export function createLogisticsCampus(input?: unknown, id?: string) {
  const parameters = resolveParameters(campusParameters, input)
  return buildModel('logistics-campus', id, parameters, (root, resources) => {
    function place(model: Model, x: number, z: number, angle = 0) {
      resources.own(model)
      model.object3D.position.set(x, 0, z)
      model.object3D.rotation.y = angle
      root.add(model.object3D)
    }
    function slab(
      name: string,
      material: 'concrete' | 'foliage',
      color: string,
      width: number,
      depth: number,
      x: number,
      z: number,
      top: number,
    ) {
      const mesh = new Mesh(
        resources.box(),
        resources.own(createIndustrialMaterial(material, color)),
      )
      mesh.name = name
      mesh.scale.set(width, 0.3, depth)
      mesh.position.set(x, top - 0.15, z)
      mesh.receiveShadow = true
      root.add(mesh)
    }
    slab('site', 'foliage', '#a0a18c', 108, 77, 0, 0, -0.042)
    slab('truck court', 'concrete', '#a6a298', 55, 31, -21, -9, -0.008)
    slab('office plaza', 'concrete', '#b7b0a1', 36, 29, 27, -9, -0.008)

    place(createWarehouse({ length: 51, width: 23, docks: 7 }, 'distribution-hall'), -22, -16.7)
    place(createOffice({ length: 25, width: 14 }, 'administration'), 27, -14.8)
    place(
      createRoad(
        { length: 100, laneWidth: 3.3, shoulderWidth: 0.55, sidewalkWidth: 1.4 },
        'campus-avenue',
      ),
      0,
      12,
    )
    if (parameters.perimeter) {
      place(createFence({ length: 93, gateWidth: 6, height: 1.9 }, 'south-fence'), 0, 25)
      place(
        createFence({ length: 38.5, gate: false, height: 1.9 }, 'west-north-fence'),
        -46.5,
        -12.75,
        Math.PI / 2,
      )
      place(
        createFence({ length: 7, gate: false, height: 1.9 }, 'west-south-fence'),
        -46.5,
        21.5,
        Math.PI / 2,
      )
    }

    if (parameters.landscaping) {
      const positions = [
        [-39, -34],
        [-29, -34],
        [-19, -34],
        [-9, -34],
        [1, -34],
        [14, -33],
        [26, -32],
        [37, -32],
        [47, -24],
        [48, -12],
        [-40, 20],
        [-29, 20],
        [-18, 20],
        [14, 20],
        [25, 20],
        [37, 20],
      ]
      positions.forEach(([x, z], i) => {
        const conifer = i % 4 === 2
        place(
          createTree(
            {
              height: 3.3 + (i % 5) * 0.36,
              crownWidth: conifer ? 2.1 : 3.2,
              habit: conifer ? 'conifer' : 'deciduous',
              seed: 11 + i * 19,
              leafColor: conifer ? '#637461' : '#829074',
            },
            'tree-' + i,
          ),
          x,
          z,
        )
      })
    }

    const spaces = 7
    const parking = resources.own(
      new InstancedMesh(
        resources.box(),
        resources.own(createIndustrialMaterial('roadMarking')),
        spaces + 2,
      ),
    )
    const marker = new Object3D()
    for (let i = 0; i <= spaces; i++) {
      marker.scale.set(0.075, 0.015, 4.6)
      marker.position.set(16.8 + i * 2.72, 0.006, -1.45)
      marker.updateMatrix()
      parking.setMatrixAt(i, marker.matrix)
    }
    marker.scale.set(spaces * 2.72, 0.015, 0.075)
    marker.position.set(16.8 + (spaces * 2.72) / 2, 0.006, -3.72)
    marker.updateMatrix()
    parking.setMatrixAt(spaces + 1, marker.matrix)
    parking.name = 'parking markings'
    parking.receiveShadow = true
    root.add(parking)
    return { gate: new Vector3(0, 0, 25), loadingCourt: new Vector3(-22, 0, 1) }
  })
}

export const logisticsCampusGenerator: ModelGenerator = {
  type: 'logistics-campus',
  parameters: campusParameters,
  create: createLogisticsCampus,
}
