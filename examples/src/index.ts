import {
  BoxGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type BufferGeometry,
  type Vector3Tuple,
} from 'three'
import {
  buildModel,
  createFactory,
  createIndustrialMaterial,
  createSolarArray,
  defineParameters,
  mountSolarArray,
  resolveParameters,
  type ModelGenerator,
} from '@industrial3d/core'

export const factoryExamples = [
  {
    label: 'Gable workshop',
    id: 'gable-workshop',
    parameters: { length: 54, width: 27, height: 8, roofType: 'gable', roofSlope: 11 },
  },
  {
    label: 'Flat logistics hall',
    id: 'flat-logistics',
    parameters: {
      length: 64,
      width: 32,
      height: 9,
      roofType: 'flat',
      wallColor: '#c2bfac',
      roofColor: '#7f8280',
      doorWidth: 7,
      windowSpacing: 7.2,
    },
  },
  {
    label: 'Compact utility shop',
    id: 'utility-shop',
    parameters: {
      length: 25,
      width: 15,
      height: 5.5,
      roofType: 'gable',
      roofSlope: 20,
      wallColor: '#829693',
      roofColor: '#637174',
      overhang: 0.44,
      doorWidth: 3.8,
      doorHeight: 3.5,
      windowWidth: 1.75,
      windowSpacing: 3.6,
    },
  },
] as const

const parkParameters = defineParameters({
  trees: {
    kind: 'boolean',
    label: 'Landscape trees',
    description: 'Show the original procedural trees at the site perimeter.',
    group: 'Site',
    default: true,
  },
  rooftopSolar: {
    kind: 'boolean',
    label: 'Rooftop solar',
    description: 'Mount two instanced arrays on the flat halls.',
    group: 'Site',
    default: true,
  },
})

/** Original fictional site built by composing the same public SDK used by consumers. */
export function createIndustrialPark(input?: unknown, id?: string) {
  const parameters = resolveParameters(parkParameters, input)
  const park = buildModel('industrial-park', id, parameters, (root, resources) => {
    const childModels = [
      createFactory(
        {
          length: 51,
          width: 25,
          height: 7,
          roofType: 'flat',
          wallColor: '#a5b4b7',
          roofColor: '#85939a',
          doorHeight: 4,
        },
        'north-hall',
      ),
      createFactory(
        {
          length: 40,
          width: 24,
          height: 6.6,
          roofType: 'flat',
          wallColor: '#c9c2aa',
          roofColor: '#8a9696',
          doorHeight: 4,
        },
        'east-hall',
      ),
      createFactory(
        {
          length: 32,
          width: 17,
          height: 6,
          roofType: 'gable',
          roofSlope: 14,
          wallColor: '#9aa9a0',
          roofColor: '#65777d',
          doorHeight: 3.9,
          windowWidth: 2.2,
        },
        'south-workshop',
      ),
    ]
    childModels.forEach((model) => resources.own(model))
    const positions = [
      [-26, 0, -17],
      [26, 0, 2],
      [-30, 0, 19],
    ] as const
    childModels.forEach((model, i) => {
      model.object3D.position.fromArray(positions[i])
      if (i === 1) model.object3D.rotation.y = Math.PI / 2
      root.add(model.object3D)
    })
    if (parameters.rooftopSolar) {
      const arrayA = resources.own(
        createSolarArray(
          { rows: 7, columns: 32, rowGap: 0.6, columnGap: 0.055, tilt: 11, mountingHeight: 0.18 },
          'north-roof-pv',
        ),
      )
      const arrayB = resources.own(
        createSolarArray(
          { rows: 7, columns: 29, rowGap: 0.55, columnGap: 0.07, tilt: 10, mountingHeight: 0.21 },
          'east-roof-pv',
        ),
      )
      mountSolarArray(childModels[0], arrayA, { margin: 0.8 })
      mountSolarArray(childModels[1], arrayB, { margin: 0.8 })
    }

    const cube = resources.own(new BoxGeometry(1, 1, 1))
    const terrain = resources.own(new MeshStandardMaterial({ color: '#9ba18e', roughness: 0.99 }))
    const hardstand = resources.own(createIndustrialMaterial('concrete', '#9b9d93'))
    const road = resources.own(createIndustrialMaterial('asphalt', '#535d61'))
    const curb = resources.own(createIndustrialMaterial('concrete', '#b8b8a9'))
    const stripe = resources.own(new MeshStandardMaterial({ color: '#dedac0', roughness: 0.95 }))
    const site = new Group()
    site.name = 'Ground and access roads'
    root.add(site)
    type Placement = { size: Vector3Tuple; position: Vector3Tuple; angle?: number }
    const groups = new Map<MeshStandardMaterial, Placement[]>()
    const place = (material: MeshStandardMaterial, placement: Placement) => {
      const batch = groups.get(material) ?? []
      batch.push(placement)
      groups.set(material, batch)
    }
    const box = (material: MeshStandardMaterial, size: Vector3Tuple, position: Vector3Tuple) =>
      place(material, { size, position })
    box(terrain, [118, 0.5, 84], [0, -0.32, 0])
    box(hardstand, [103, 0.14, 68], [0, -0.07, 0])
    box(road, [105, 0.03, 7.7], [0, 0.015, 32])
    box(road, [7.7, 0.03, 56.95], [0, 0.015, -0.325])
    box(road, [48.15, 0.03, 6.2], [-27.925, 0.015, 0])
    for (const z of [28.02, 35.98]) box(curb, [105, 0.105, 0.19], [0, 0.048, z])
    for (const x of [-4.02, 4.02]) box(curb, [0.19, 0.095, 26.5], [x, 0.046, 15])
    for (let x = -49; x <= 49; x += 5) {
      if (Math.abs(x) > 5) box(stripe, [2.2, 0.008, 0.13], [x, 0.035, 32])
    }
    for (let z = -27; z < 30; z += 5) {
      if (Math.abs(z) > 3) box(stripe, [0.13, 0.008, 2.2], [0, 0.035, z])
    }
    for (let i = 0; i < 7; i++) {
      box(stripe, [0.12, 0.009, 4.3], [17 + 2.8 * i, 0.01, 23.3])
    }
    box(stripe, [16.9, 0.012, 0.12], [25.4, 0.01, 21.15])

    const plants = new Map<MeshStandardMaterial, BufferGeometry>()
    if (parameters.trees) {
      const trunk = resources.own(new CylinderGeometry(0.095, 0.15, 2.7, 6))
      const crown = resources.own(new DodecahedronGeometry(1, 1))
      const bark = resources.own(new MeshStandardMaterial({ color: '#6f6253', roughness: 1 }))
      const leaves = ['#657b66', '#728371', '#7a896a'].map((color) =>
        resources.own(new MeshStandardMaterial({ color, roughness: 0.98, flatShading: true })),
      )
      plants.set(bark, trunk)
      leaves.forEach((leaf) => plants.set(leaf, crown))
      const locations = [
        [-55, -30],
        [-55, -20],
        [-55, -9],
        [-55, 4],
        [-55, 16],
        [-55, 26],
        [-43, -36],
        [-32, -36],
        [-20, -36],
        [-9, -36],
        [12, -36],
        [24, -36],
        [37, -36],
        [49, -31],
        [51, -20],
        [52, -8],
        [52, 10],
        [52, 21],
        [46, 38],
        [-43, 38],
      ]
      locations.forEach(([x, z], i) => {
        place(bark, { size: [1, 1, 1], position: [x, 1.28, z] })
        for (let cluster = 0; cluster < 3; cluster++) {
          const angle = i * 2.399 + cluster * 2.094
          place(leaves[(i + cluster) % leaves.length], {
            position: [
              x + Math.cos(angle) * 0.62,
              2.65 + ((i + cluster) % 4) * 0.29,
              z + Math.sin(angle) * 0.58,
            ],
            size: [1.1 + (i % 3) * 0.14, 1.3, 1.06],
            angle,
          })
        }
      })
    }
    const dummy = new Object3D()
    for (const [material, placements] of groups) {
      const plant = plants.get(material)
      const mesh = resources.own(new InstancedMesh(plant ?? cube, material, placements.length))
      placements.forEach(({ size, position, angle }, i) => {
        dummy.scale.fromArray(size)
        dummy.position.fromArray(position)
        dummy.rotation.y = angle ?? 0
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
      mesh.receiveShadow = !plant
      mesh.castShadow = Boolean(plant)
      site.add(mesh)
    }

    return { entrance: new Vector3(0, 0, 35.5) }
  })
  return park
}

export const industrialParkGenerator: ModelGenerator = {
  type: 'industrial-park',
  parameters: parkParameters,
  create: createIndustrialPark,
}

export { createLogisticsCampus, logisticsCampusGenerator } from './logistics-campus.js'
export { createServiceYard, serviceYardGenerator } from './service-yard.js'
export { createEnergyStation, energyStationGenerator } from './energy-station.js'

export {
  createRooftopHeatmap,
  rooftopHeatmapGenerator,
  rooftopPanelIds,
  rooftopPowerLimit,
  rooftopPowerPalette,
  type RooftopHeatmapModel,
} from './rooftop-heatmap.js'
