import { BoxGeometry, Mesh, PlaneGeometry, Vector3 } from 'three'
import { BoxBatches } from '../geometry.js'
import { createAsphaltMaterial, createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const roadParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Length',
    description: 'Straight road length along X.',
    group: 'Dimensions',
    default: 32,
    min: 12,
    max: 240,
    step: 0.5,
    unit: 'm',
  },
  lanes: {
    kind: 'number',
    label: 'Lanes',
    description: 'Number of travel lanes across Z.',
    group: 'Layout',
    default: 2,
    min: 1,
    max: 6,
    step: 1,
    integer: true,
  },
  laneWidth: {
    kind: 'number',
    label: 'Lane width',
    description: 'Width of each travel lane.',
    group: 'Layout',
    default: 3.4,
    min: 2.5,
    max: 4.5,
    step: 0.05,
    unit: 'm',
  },
  shoulderWidth: {
    kind: 'number',
    label: 'Shoulder width',
    description: 'Paved shoulder width on each side.',
    group: 'Layout',
    default: 0.85,
    min: 0,
    max: 3,
    step: 0.05,
    unit: 'm',
  },
  sidewalk: {
    kind: 'boolean',
    label: 'Sidewalks',
    description: 'Adds a sidewalk and raised curb along each side.',
    group: 'Roadside',
    default: true,
  },
  sidewalkWidth: {
    kind: 'number',
    label: 'Sidewalk width',
    description: 'Width of each sidewalk, measured from the pavement edge.',
    group: 'Roadside',
    default: 1.55,
    min: 0.8,
    max: 3.5,
    step: 0.05,
    unit: 'm',
  },
  crossing: {
    kind: 'boolean',
    label: 'Pedestrian crossing',
    description: 'Adds a crossing 4.5 m before the +X endpoint.',
    group: 'Markings',
    default: true,
  },
  surfaceColor: {
    kind: 'color',
    label: 'Asphalt color',
    description: 'Base color of the procedural asphalt surface.',
    group: 'Finishes',
    default: '#4f5557',
  },
})

export type RoadOptions = OptionsOf<typeof roadParameters>

/** Create a centered straight road with the asphalt surface at Y = 0 and endpoints along X. */
export function createRoad(options?: Partial<RoadOptions>, id?: string) {
  return generateRoad(options, id)
}

export function generateRoad(input?: unknown, id?: string) {
  const p = resolveParameters(roadParameters, input)
  const trafficWidth = p.lanes * p.laneWidth
  const width = trafficWidth + 2 * p.shoulderWidth
  const half = p.length / 2
  const crossX = half - 4.5
  return buildModel('road', id, p, (root, resources) => {
    const batches = new BoxBatches(root, resources, {
      sidewalk: {
        material: resources.own(createIndustrialMaterial('concrete', '#a7a59c')),
        castShadow: false,
      },
      curb: { material: resources.own(createIndustrialMaterial('concrete', '#c1bbb0')) },
      joint: {
        material: resources.own(createIndustrialMaterial('concrete', '#88867d')),
        castShadow: false,
      },
      paint: {
        material: resources.own(createIndustrialMaterial('roadMarking')),
        castShadow: false,
      },
      centerline: {
        material: resources.own(createIndustrialMaterial('roadMarking', '#bb9d61')),
        castShadow: false,
      },
    })
    // The textured pavement closes the roadbed. A second top face flickers in wide scenes.
    const bedGeometry = resources.own(new BoxGeometry(p.length, 0.201, width))
    const { normal } = bedGeometry.attributes
    bedGeometry.setIndex(
      Array.from(bedGeometry.getIndex()!.array).filter((index) => normal.getY(index) <= 0),
    )
    bedGeometry.clearGroups()
    const bed = new Mesh(
      bedGeometry,
      resources.own(createIndustrialMaterial('asphalt', p.surfaceColor)),
    )
    bed.name = 'roadbed'
    bed.userData.partId = 'roadbed'
    bed.position.y = -0.1005
    bed.receiveShadow = true
    root.add(bed)

    const geometry = resources.own(new PlaneGeometry(p.length, width))
    geometry.rotateX(-Math.PI / 2)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (uv.getX(i) * p.length) / 1.5, (uv.getY(i) * width) / 1.5)
    }
    const surface = new Mesh(geometry, createAsphaltMaterial(resources, p.surfaceColor))
    surface.name = 'surface'
    surface.userData.partId = 'pavement'
    surface.receiveShadow = true
    root.add(surface)

    const stripe = (finish: string, x1: number, x2: number, z: number, depth: number, id: string) =>
      batches.add(finish, [x2 - x1, 0.008, depth], [(x1 + x2) / 2, 0.007, z], id)
    const sections = p.crossing
      ? [
          [-half, crossX - 1.7],
          [crossX + 1.7, half],
        ]
      : [[-half, half]]
    for (let lane = 1; lane < p.lanes; lane++) {
      const middle = lane === p.lanes / 2
      const z = -trafficWidth / 2 + lane * p.laneWidth
      for (const [start, end] of sections) {
        for (let x = start + 0.48; x + 0.55 < end; x += 3.9) {
          stripe(
            middle ? 'centerline' : 'paint',
            x,
            Math.min(x + 1.85, end),
            z,
            0.105,
            'lane/' + lane,
          )
        }
      }
    }
    for (const sign of [-1, 1]) {
      for (const [start, end] of sections) {
        stripe('paint', start, end, sign * (trafficWidth / 2 - 0.12), 0.085, 'edge')
      }
      if (p.sidewalk) {
        const z = sign * (width / 2 + p.sidewalkWidth / 2)
        batches.add('sidewalk', [p.length, 0.24, p.sidewalkWidth], [0, -0.06, z], 'sidewalk')
        batches.add('curb', [p.length, 0.2, 0.16], [0, 0.004, sign * (width / 2 + 0.08)], 'curb')
        for (let x = -half + 1.75; x < half; x += 1.75) {
          batches.add(
            'joint',
            [0.034, 0.005, p.sidewalkWidth - 0.18],
            [x, 0.061, z + sign * 0.09],
            'sidewalk/joint',
          )
        }
      }
    }
    if (p.crossing) {
      const stripes = Math.floor(trafficWidth / 0.62)
      for (let i = 0; i < stripes; i++) {
        const z = (i - (stripes - 1) / 2) * 0.62
        stripe('paint', crossX - 1.31, crossX + 1.31, z, 0.32, 'crosswalk/' + i)
      }
    }
    batches.flush()
    return { start: new Vector3(-half, 0, 0), end: new Vector3(half, 0, 0) }
  })
}
