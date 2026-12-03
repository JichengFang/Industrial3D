import { ExtrudeGeometry, Group, MathUtils, Mesh, Shape, Vector3 } from 'three'
import { BoxBatches, dimensionTolerance, type BoxStyle } from '../geometry.js'
import { buildModel } from '../model.js'
import { createIndustrialMaterial } from '../materials.js'
import { defineParameters, isRecord, ModelConfigError, resolveParameters } from '../parameters.js'
import type { Model } from '../types.js'
import type { OptionsOf } from '../types.js'

export const factoryParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Length',
    description: 'Wall length along X.',
    group: 'Dimensions',
    default: 54,
    min: 8,
    max: 180,
    step: 0.5,
    unit: 'm',
  },
  width: {
    kind: 'number',
    label: 'Width',
    description: 'Wall width along Z.',
    group: 'Dimensions',
    default: 27,
    min: 6,
    max: 100,
    step: 0.5,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Eave height',
    description: 'Ground to top of the facade.',
    group: 'Dimensions',
    default: 8,
    min: 3.5,
    max: 30,
    step: 0.1,
    unit: 'm',
  },
  roofType: {
    kind: 'select',
    label: 'Roof profile',
    description: 'Flat deck or a two-sided roof with an X-axis ridge.',
    group: 'Roof',
    default: 'gable',
    options: ['flat', 'gable'],
  },
  roofSlope: {
    kind: 'number',
    label: 'Roof pitch',
    description: 'Pitch of each gable slope. Flat roofs use 0°.',
    group: 'Roof',
    default: 11,
    min: 0,
    max: 38,
    step: 1,
    unit: '°',
  },
  overhang: {
    kind: 'number',
    label: 'Eave overhang',
    description: 'Horizontal roof extension on each edge.',
    group: 'Roof',
    default: 0.65,
    min: 0.1,
    max: 2,
    step: 0.05,
    unit: 'm',
  },
  wallColor: {
    kind: 'color',
    label: 'Cladding',
    description: 'Paint color for the corrugated steel panels.',
    group: 'Finishes',
    default: '#aeb9bb',
  },
  roofColor: {
    kind: 'color',
    label: 'Roof metal',
    description: 'Standing-seam roof finish.',
    group: 'Finishes',
    default: '#718188',
  },
  windows: {
    kind: 'boolean',
    label: 'Include windows',
    description: 'Place ribbon windows in available facade bays.',
    group: 'Openings',
    default: true,
  },
  windowWidth: {
    kind: 'number',
    label: 'Window width',
    description: 'Nominal opening width. Narrow bays fit fewer windows.',
    group: 'Openings',
    default: 3,
    min: 0.6,
    max: 8,
    step: 0.1,
    unit: 'm',
  },
  windowHeight: {
    kind: 'number',
    label: 'Window height',
    description: 'Nominal opening height, adapted to the facade height.',
    group: 'Openings',
    default: 1.2,
    min: 0.4,
    max: 3,
    step: 0.1,
    unit: 'm',
  },
  windowSpacing: {
    kind: 'number',
    label: 'Window pitch',
    description: 'Target center-to-center spacing.',
    group: 'Openings',
    default: 5.3,
    min: 1,
    max: 16,
    step: 0.1,
    unit: 'm',
  },
  doorWidth: {
    kind: 'number',
    label: 'Dock door width',
    description: 'Width of the front loading door.',
    group: 'Openings',
    default: 5,
    min: 1.6,
    max: 12,
    step: 0.1,
    unit: 'm',
  },
  doorHeight: {
    kind: 'number',
    label: 'Dock door height',
    description: 'Height of the front sectional door.',
    group: 'Openings',
    default: 4.6,
    min: 2,
    max: 12,
    step: 0.1,
    unit: 'm',
  },
})

export type FactoryOptions = OptionsOf<typeof factoryParameters>

export interface RoofDeck {
  readonly width: number
  readonly length: number
  readonly height: number
}

export interface FactoryModel extends Model<FactoryOptions> {
  /** Clear, rectangular mounting area inside the parapet on flat roofs. */
  readonly roofDeck: RoofDeck | null
}

const deckThickness = 0.22
const plinth = 0.34
const wallDepth = 0.19

type Opening = {
  id: string
  center: number
  width: number
  bottom: number
  top: number
  kind: 'door' | 'window'
}

function facade(
  batches: BoxBatches,
  p: FactoryOptions,
  side: string,
  along: number,
  depth: number,
  angle: number,
) {
  const s = Math.round(Math.sin(angle))
  const c = Math.round(Math.cos(angle))
  const add = (
    finish: string,
    w: number,
    h: number,
    d: number,
    u: number,
    y: number,
    v: number,
    id?: string,
  ) =>
    batches.add(
      finish,
      [w, h, d],
      [c * u + s * (depth / 2 + v), y, -s * u + c * (depth / 2 + v)],
      id,
      [0, angle, 0],
    )
  const openings: Opening[] = []
  if (side === 'front')
    openings.push({
      id: 'front/door',
      center: 0,
      width: p.doorWidth,
      bottom: 0,
      top: p.doorHeight,
      kind: 'door',
    })

  if (p.windows) {
    const bottom = side === 'front' ? Math.max(plinth + 0.25, p.height * 0.62) : p.height * 0.61
    const top = Math.min(p.height - 0.35, bottom + p.windowHeight)
    const pitch = Math.max(p.windowSpacing, p.windowWidth + 0.6)
    const count = Math.max(0, 1 + Math.floor((along - p.windowWidth - 1.35) / pitch))
    for (let i = 0; i < count && top - bottom >= 0.35; i++) {
      const center = (i - (count - 1) / 2) * pitch
      if (
        side === 'front' &&
        bottom < p.doorHeight + 0.3 &&
        Math.abs(center) < (p.doorWidth + p.windowWidth) / 2 + 0.55
      )
        continue
      openings.push({
        id: side + '/window/' + (i + 1),
        center,
        width: p.windowWidth,
        bottom,
        top,
        kind: 'window',
      })
    }
  }

  // Split the facade into horizontal bands at sill and lintel heights. Each
  // band spans only the solid intervals, leaving real recesses behind frames.
  const levels = [
    ...new Set([0, plinth, p.height, ...openings.flatMap(({ bottom, top }) => [bottom, top])]),
  ].sort((a, b) => a - b)
  const ribs = Math.ceil(along / 0.58)
  const ribPitch = along / ribs
  for (let band = 0; band < levels.length - 1; band++) {
    const low = levels[band]
    const high = levels[band + 1]
    const y = (low + high) / 2
    const active = openings
      .filter((o) => low >= o.bottom && high <= o.top)
      .sort((a, b) => a.center - b.center)
    let start = -along / 2
    const solid = (end: number) => {
      if (end <= start + 0.0001) return
      add(
        low < plinth ? 'concrete' : 'cladding',
        end - start,
        high - low,
        wallDepth,
        (start + end) / 2,
        y,
        -wallDepth / 2,
        side + '/wall',
      )
      if (low < plinth) return
      for (let rib = 0; rib < ribs; rib++) {
        const u = -along / 2 + (rib + 0.5) * ribPitch
        if (u > start + 0.033 && u < end - 0.033) add('rib', 0.065, high - low, 0.035, u, y, 0.014)
      }
    }
    for (const opening of active) {
      solid(opening.center - opening.width / 2)
      start = opening.center + opening.width / 2
    }
    solid(along / 2)
  }

  for (const o of openings) {
    const h = o.top - o.bottom
    const y = (o.top + o.bottom) / 2
    const frame = o.kind === 'door' ? 0.16 : 0.078
    add('reveal', o.width, h, 0.07, o.center, y, -0.08, o.id)
    add(
      o.kind === 'door' ? 'door' : 'glass',
      o.width - frame,
      h - frame,
      0.032,
      o.center,
      y,
      -0.029,
      o.id,
    )
    for (const sign of [-1, 1]) {
      add(
        'frame',
        frame,
        h + (o.kind === 'door' ? frame / 2 : frame),
        0.14,
        o.center + (sign * o.width) / 2,
        y + (o.kind === 'door' ? frame / 4 : 0),
        0.013,
        o.id,
      )
      if (o.kind === 'window' || sign > 0)
        add('frame', o.width, frame, 0.14, o.center, y + (sign * h) / 2, 0.013, o.id)
    }
    if (o.kind === 'window') {
      const panes = Math.max(2, Math.round(o.width / 1.05))
      for (let pane = 1; pane < panes; pane++) {
        add(
          'mullion',
          0.045,
          h,
          0.07,
          o.center - o.width / 2 + (pane * o.width) / panes,
          y,
          0.006,
          o.id,
        )
      }
      add('frame', o.width + 0.24, 0.055, 0.23, o.center, o.bottom - 0.025, 0.04, o.id + '/sill')
    } else {
      const strips = Math.ceil(h / 0.37)
      for (let slat = 1; slat < strips; slat++)
        add(
          'doorSeam',
          o.width - 0.12,
          0.025,
          0.02,
          o.center,
          o.bottom + (slat * h) / strips,
          -0.004,
          o.id,
        )
      add('flash', o.width + 0.58, 0.13, 0.54, o.center, o.top + 0.16, 0.18, o.id + '/hood')
      for (const sign of [-1, 1]) {
        add(
          'safety',
          0.15,
          0.78,
          0.15,
          o.center + sign * (o.width / 2 + 0.39),
          0.39,
          0.48,
          o.id + '/bollard',
        )
      }
    }
  }

  for (const sign of [-1, 1]) {
    add(
      'flash',
      0.19,
      p.height - plinth,
      0.09,
      sign * (along / 2 - 0.11),
      (p.height + plinth) / 2,
      0.025,
      side + '/corner',
    )
    if (c !== 0) {
      add(
        'drain',
        0.1,
        p.height - 0.5,
        0.11,
        sign * (along / 2 - 0.46),
        (p.height + 0.32) / 2,
        0.14,
        side + '/downpipe',
      )
      for (const fraction of [0.25, 0.52, 0.78])
        add('frame', 0.18, 0.055, 0.15, sign * (along / 2 - 0.46), p.height * fraction, 0.11)
    }
  }
  add('flash', along - 0.16, 0.09, 0.24, 0, plinth + 0.045, -0.04, side + '/base-trim')
}

function addRoof(batches: BoxBatches, p: FactoryOptions, slope: number) {
  const length = p.length + 2 * p.overhang
  const halfWidth = p.width / 2 + p.overhang
  const ridge = p.height + (p.width / 2) * Math.tan(slope)
  const top = p.height + deckThickness
  if (p.roofType === 'flat') {
    batches.add(
      'roof',
      [length, deckThickness, halfWidth * 2],
      [0, p.height + deckThickness / 2, 0],
      'roof/deck',
    )
    const seams = Math.ceil(length / 1.15)
    for (let i = 1; i < seams; i++)
      batches.add(
        'roofSeam',
        [0.036, 0.028, halfWidth * 2 - 0.45],
        [-length / 2 + (i * length) / seams, top + 0.008, 0],
      )
    for (const sign of [-1, 1]) {
      batches.add(
        'flash',
        [length, 0.36, 0.13],
        [0, top + 0.15, sign * (halfWidth - 0.065)],
        'roof/parapet',
      )
      batches.add(
        'flash',
        [0.13, 0.36, halfWidth * 2 - 0.24],
        [sign * (length / 2 - 0.065), top + 0.15, 0],
        'roof/parapet',
      )
    }
    return
  }
  const slant = halfWidth / Math.cos(slope)
  for (const sign of [-1, 1]) {
    const angle = sign * slope
    const z = (sign * halfWidth) / 2
    const y = ridge - (halfWidth / 2) * Math.tan(slope) + deckThickness / 2
    const rotation: [number, number, number] = [angle, 0, 0]
    batches.add('roof', [length, deckThickness, slant + 0.035], [0, y, z], 'roof/slope', rotation)
    const seams = Math.ceil(length / 1.08)
    for (let i = 1; i < seams; i++) {
      batches.add(
        'roofSeam',
        [0.043, 0.055, slant - 0.06],
        [
          -length / 2 + (i * length) / seams,
          y + 0.116 * Math.cos(angle),
          z + 0.116 * Math.sin(angle),
        ],
        undefined,
        rotation,
      )
    }
    for (const x of [-length / 2, length / 2]) {
      batches.add(
        'flash',
        [0.15, 0.21, slant + 0.07],
        [x, y + 0.05, z + 0.026 * sign],
        'roof/rake',
        rotation,
      )
    }
    batches.add(
      'flash',
      [length + 0.07, 0.21, 0.23],
      [0, ridge - halfWidth * Math.tan(slope) + 0.13, sign * (halfWidth + 0.034)],
      'roof/gutter',
    )
  }
  batches.add(
    'flash',
    [length + 0.15, 0.11, 0.33],
    [0, ridge + deckThickness + 0.024, 0],
    'roof/ridge',
  )
}

/** Generate a factory centered on XZ. Its loading facade faces +Z and its ridge follows X. */
export function createFactory(options?: Partial<FactoryOptions>, id?: string): FactoryModel {
  return generateFactory(options, id)
}

export function generateFactory(input?: unknown, id?: string): FactoryModel {
  const p = resolveParameters(factoryParameters, input)
  if (p.roofType === 'gable' && p.roofSlope <= 0)
    throw new ModelConfigError('roofSlope', 'Gable roofs require a positive pitch')
  if (p.roofType === 'flat') p.roofSlope = 0
  if (p.doorWidth > p.length - 1.65 + dimensionTolerance)
    throw new ModelConfigError(
      'doorWidth',
      'Leave at least 1.65 m for the side jambs and corner trim',
    )
  const doorHeightLimit = p.height - 0.4 + dimensionTolerance
  if ((!isRecord(input) || !Object.hasOwn(input, 'doorHeight')) && p.doorHeight > doorHeightLimit) {
    p.doorHeight = Math.floor(doorHeightLimit * 10) / 10
  }
  if (p.doorHeight > doorHeightLimit)
    throw new ModelConfigError('doorHeight', 'Leave at least 0.4 m above the door')
  const roofDeck =
    p.roofType === 'flat'
      ? Object.freeze({
          length: p.length + 2 * p.overhang - 0.5,
          width: p.width + 2 * p.overhang - 0.5,
          height: p.height + deckThickness + 0.03,
        })
      : null
  const slope = MathUtils.degToRad(p.roofSlope)
  const model = buildModel('factory', id, p, (root, resources) => {
    const finishes = {
      cladding: createIndustrialMaterial('cladding', p.wallColor),
      rib: createIndustrialMaterial('cladding', p.wallColor),
      concrete: createIndustrialMaterial('concrete'),
      roof: createIndustrialMaterial('roof', p.roofColor),
      roofSeam: createIndustrialMaterial('roof', p.roofColor),
      glass: createIndustrialMaterial('glazing'),
      frame: createIndustrialMaterial('aluminum', '#b9c3c5'),
      mullion: createIndustrialMaterial('paintedMetal', '#64747a'),
      flash: createIndustrialMaterial('paintedMetal', '#4e5e64'),
      drain: createIndustrialMaterial('paintedMetal', '#7d8a8b'),
      reveal: createIndustrialMaterial('polymer'),
      door: createIndustrialMaterial('cladding', '#68777f'),
      doorSeam: createIndustrialMaterial('paintedMetal', '#52626a'),
      safety: createIndustrialMaterial('paintedMetal', '#bd934c'),
    }
    finishes.rib.color.multiplyScalar(0.91)
    finishes.roofSeam.color.multiplyScalar(0.83)
    const styles: Record<string, BoxStyle> = Object.fromEntries(
      Object.entries(finishes).map(([name, material]) => [
        name,
        {
          material: resources.own(material),
          castShadow: !['rib', 'roofSeam', 'mullion', 'doorSeam'].includes(name),
        },
      ]),
    )
    const batches = new BoxBatches(root, resources, styles)
    facade(batches, p, 'front', p.length, p.width, 0)
    facade(batches, p, 'left', p.width, p.length, Math.PI / 2)
    facade(batches, p, 'back', p.length, p.width, Math.PI)
    facade(batches, p, 'right', p.width, p.length, -Math.PI / 2)
    batches.add('concrete', [p.length, 0.12, p.width], [0, 0.06, 0], 'foundation')
    const rise = (p.width / 2) * Math.tan(slope)
    if (p.roofType === 'gable') {
      const profile = new Shape()
      profile.moveTo(-p.width / 2, 0)
      profile.lineTo(p.width / 2, 0)
      profile.lineTo(0, rise)
      profile.closePath()
      const triangles = resources.own(
        new ExtrudeGeometry(profile, { depth: wallDepth, bevelEnabled: false }),
      )
      const roofEnds = new Group()
      roofEnds.name = 'Gable ends'
      for (const sign of [-1, 1]) {
        const end = new Mesh(triangles, finishes.cladding)
        end.rotation.y = (sign * Math.PI) / 2
        end.position.set(sign * (p.length / 2 - wallDepth), p.height, 0)
        end.userData.partId = sign > 0 ? 'gable/positive-x' : 'gable/negative-x'
        end.castShadow = end.receiveShadow = true
        roofEnds.add(end)
      }
      root.add(roofEnds)
    }
    addRoof(batches, p, slope)
    batches.flush()
    return {
      frontDoor: new Vector3(0, 0, p.width / 2),
      ...(roofDeck
        ? { roofDeck: new Vector3(0, roofDeck.height, 0) }
        : { ridge: new Vector3(0, p.height + rise + deckThickness, 0) }),
    }
  })
  return { ...model, roofDeck }
}
