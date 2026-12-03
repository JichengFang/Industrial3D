import { Color, MathUtils, Vector3, type ColorRepresentation, type Intersection } from 'three'
import { BoxBatches, type BoxStyle } from '../geometry.js'
import { createIndustrialMaterial, createPhotovoltaicGlass } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, ModelConfigError, resolveParameters } from '../parameters.js'
import type { Model, OptionsOf } from '../types.js'

const panelGeometry = defineParameters({
  length: {
    kind: 'number',
    label: 'Module length',
    description: 'Length along the long side of the module.',
    group: 'Module',
    default: 2.278,
    min: 0.5,
    max: 4,
    step: 0.001,
    unit: 'm',
  },
  width: {
    kind: 'number',
    label: 'Module width',
    description: 'Length along the short side of the module.',
    group: 'Module',
    default: 1.134,
    min: 0.35,
    max: 3,
    step: 0.001,
    unit: 'm',
  },
  thickness: {
    kind: 'number',
    label: 'Frame depth',
    description: 'Total module thickness along its normal.',
    group: 'Module',
    default: 0.035,
    min: 0.018,
    max: 0.15,
    step: 0.001,
    unit: 'm',
  },
  orientation: {
    kind: 'select',
    label: 'Orientation',
    description: 'Portrait puts the long edge along Z. Landscape puts it along X.',
    group: 'Module',
    default: 'portrait',
    options: ['portrait', 'landscape'],
  },
  cellColumns: {
    kind: 'number',
    label: 'Cells across',
    description: 'Cells across the module in portrait orientation.',
    group: 'Cells',
    default: 6,
    min: 2,
    max: 12,
    step: 1,
    integer: true,
  },
  cellRows: {
    kind: 'number',
    label: 'Cells along',
    description: 'Cells along the module in portrait orientation.',
    group: 'Cells',
    default: 12,
    min: 2,
    max: 24,
    step: 1,
    integer: true,
  },
  tilt: {
    kind: 'number',
    label: 'Tilt',
    description: 'Slope from horizontal, rising toward +Z.',
    group: 'Mounting',
    default: 16,
    min: 0,
    max: 70,
    step: 1,
    unit: '°',
  },
})

export const solarPanelParameters = defineParameters({
  ...panelGeometry,
  stand: {
    kind: 'boolean',
    label: 'Mounting stand',
    description: 'Add support rails, posts and bearing plates.',
    group: 'Mounting',
    default: true,
  },
  clearance: {
    kind: 'number',
    label: 'Low edge clearance',
    description:
      'Vertical distance from the mounting plane to the lowest module corner when the stand is enabled.',
    group: 'Mounting',
    default: 0.3,
    min: 0.1,
    max: 2,
    step: 0.01,
    unit: 'm',
  },
})

export const solarArrayParameters = defineParameters({
  rows: {
    kind: 'number',
    label: 'Rows',
    description: 'Rows along +Z, indexed from zero.',
    group: 'Layout',
    default: 5,
    min: 1,
    max: 128,
    step: 1,
    integer: true,
  },
  columns: {
    kind: 'number',
    label: 'Columns',
    description: 'Columns along +X, indexed from zero.',
    group: 'Layout',
    default: 10,
    min: 1,
    max: 128,
    step: 1,
    integer: true,
  },
  rowGap: {
    kind: 'number',
    label: 'Row gap',
    description:
      'Minimum clear gap between projected modules along Z. Rows spread further if the supports require it.',
    group: 'Layout',
    default: 0.48,
    min: 0,
    max: 10,
    step: 0.01,
    unit: 'm',
  },
  columnGap: {
    kind: 'number',
    label: 'Column gap',
    description: 'Clear gap between module frames along X.',
    group: 'Layout',
    default: 0.06,
    min: 0,
    max: 5,
    step: 0.01,
    unit: 'm',
  },
  ...panelGeometry,
  mountingHeight: {
    kind: 'number',
    label: 'Low edge height',
    description: 'Vertical gap from the mounting plane to the lowest corner of each module.',
    group: 'Mounting',
    default: 0.31,
    min: 0.09,
    max: 3,
    step: 0.01,
    unit: 'm',
  },
})

export type SolarPanelOptions = OptionsOf<typeof solarPanelParameters>
export type SolarArrayOptions = OptionsOf<typeof solarArrayParameters>
export type PanelId = `r${number}c${number}`
export interface PanelPart {
  readonly id: PanelId
  readonly index: number
  readonly row: number
  readonly column: number
  /** Center of the module frame in array-local coordinates. */
  readonly center: Vector3
}

export interface SolarArrayModel extends Model<SolarArrayOptions> {
  readonly panelCount: number
  getPanel(id: PanelId | number | string): PanelPart | undefined
  panelFromIntersection(hit: Intersection): PanelPart | undefined
  setPanelColor(id: PanelId | number, color: ColorRepresentation): void
  /** Validate all references before changing any panel colors. */
  setPanelColors(changes: Iterable<readonly [PanelId | number, ColorRepresentation]>): void
  resetPanelColors(id?: PanelId | number): void
}

type ModuleOptions = OptionsOf<typeof panelGeometry>
const defaultColor = new Color('#364f72')

function moduleLayout(p: ModuleOptions) {
  if (p.length < p.width)
    throw new ModelConfigError('length', 'Module length must be at least its width')
  const portrait = p.orientation === 'portrait'
  const width = portrait ? p.width : p.length
  const length = portrait ? p.length : p.width
  const tilt = MathUtils.degToRad(p.tilt)
  return {
    x: width,
    z: length,
    tilt,
    sin: Math.sin(tilt),
    cos: Math.cos(tilt),
    cellX: portrait ? p.cellColumns : p.cellRows,
    cellZ: portrait ? p.cellRows : p.cellColumns,
    projectedZ: length * Math.cos(tilt) + p.thickness * Math.sin(tilt),
  }
}

type Layout = ReturnType<typeof moduleLayout>

function moduleCenter(layout: Layout, thickness: number, clearance: number) {
  return clearance + (layout.z * layout.sin + thickness * layout.cos) / 2
}

const footSize = 0.12

function supportLayout(layout: Layout, thickness: number) {
  const railY = -thickness / 2 - 0.023
  const railOffset = layout.z * 0.29
  const footCenter = -railY * layout.sin
  const halfRailSpan = railOffset * layout.cos
  const footDepth = Math.min(footSize, 2 * halfRailSpan)
  // The feet extend further in Z than the rails or posts at the same centers.
  const footHalfSpan = halfRailSpan + footDepth / 2
  const panelHalfSpan = layout.projectedZ / 2
  const minZ = Math.min(-panelHalfSpan, footCenter - footHalfSpan)
  const maxZ = Math.max(panelHalfSpan, footCenter + footHalfSpan)
  return { railY, railOffset, footDepth, projectedZ: maxZ - minZ }
}

function arrayRowPitch(layout: Layout, mountedDepth: number, rowGap: number) {
  return Math.max(layout.projectedZ + rowGap, mountedDepth)
}

/** Projected X/Z extents including supports, before any caller transform. */
export function getSolarArrayFootprint(options?: Partial<SolarArrayOptions>) {
  const p = resolveParameters(solarArrayParameters, options)
  const layout = moduleLayout(p)
  const support = supportLayout(layout, p.thickness)
  const pitchZ = arrayRowPitch(layout, support.projectedZ, p.rowGap)
  return {
    length: p.columns * layout.x + (p.columns - 1) * p.columnGap,
    width: support.projectedZ + (p.rows - 1) * pitchZ,
  }
}

function addPanel(
  batches: BoxBatches,
  layout: Layout,
  t: number,
  center: Vector3,
  id: string,
  support: ReturnType<typeof supportLayout> | undefined,
) {
  const { x, z, sin, cos, tilt } = layout
  const frame = Math.min(0.036, x / 13)
  const rotation: [number, number, number] = [-tilt, 0, 0]
  const add = (finish: string, size: [number, number, number], u: number, y: number, v: number) =>
    batches.add(
      finish,
      size,
      [center.x + u, center.y + y * cos + v * sin, center.z - y * sin + v * cos],
      id,
      rotation,
    )
  add('glass', [x - 2 * frame, 0.004, z - 2 * frame], 0, t * 0.35, 0)
  add('backsheet', [x - frame, t * 0.43, z - frame], 0, -t * 0.22, 0)
  for (const sign of [-1, 1]) {
    add('frame', [frame, t, z], (sign * (x - frame)) / 2, 0, 0)
    add('frame', [x - 2 * frame, t, frame], 0, 0, (sign * (z - frame)) / 2)
    if (!support) continue
    const v = sign * support.railOffset
    const { railY } = support
    const railHeight = center.y + railY * cos + v * sin
    const railZ = center.z - railY * sin + v * cos
    add('mount', [x * 0.9, 0.047, 0.05], 0, railY, v)
    for (const u of [-x * 0.31, x * 0.31]) {
      batches.add('mount', [0.048, railHeight, 0.048], [center.x + u, railHeight / 2, railZ], id)
      batches.add('foot', [footSize, 0.036, support.footDepth], [center.x + u, 0.018, railZ], id)
    }
  }
}

function mountingSettings(p: SolarPanelOptions | SolarArrayOptions) {
  if ('rows' in p)
    return {
      rows: p.rows,
      columns: p.columns,
      stand: true,
      clearance: p.mountingHeight,
      rowGap: p.rowGap,
      columnGap: p.columnGap,
    }
  return {
    rows: 1,
    columns: 1,
    stand: p.stand,
    clearance: p.stand ? p.clearance : 0,
    rowGap: 0,
    columnGap: 0,
  }
}

function generate<P extends SolarPanelOptions | SolarArrayOptions>(
  type: 'solar-panel' | 'solar-array',
  p: P,
  id?: string,
) {
  const layout = moduleLayout(p)
  const { rows, columns, stand, clearance, rowGap, columnGap } = mountingSettings(p)
  const centerY = moduleCenter(layout, p.thickness, clearance)
  const pitchX = layout.x + columnGap
  const support = stand ? supportLayout(layout, p.thickness) : undefined
  const pitchZ = arrayRowPitch(layout, support?.projectedZ ?? layout.projectedZ, rowGap)
  const parts: PanelPart[] = []
  const panelIndex = new Map<string, number>()
  const meshes = new Set<Intersection['object']>()
  let paint: ((index: number, color: Color) => void) | undefined
  let flushPaint: (() => void) | undefined
  const model = buildModel(type, id, p, (root, resources) => {
    const finishes: Record<string, BoxStyle> = {
      glass: {
        material: createPhotovoltaicGlass(resources, layout.cellX, layout.cellZ),
        castShadow: false,
      },
      backsheet: { material: resources.own(createIndustrialMaterial('polymer')) },
      frame: { material: resources.own(createIndustrialMaterial('aluminum')) },
      mount: { material: resources.own(createIndustrialMaterial('paintedMetal', '#819198')) },
      foot: { material: resources.own(createIndustrialMaterial('paintedMetal', '#657579')) },
    }
    const batches = new BoxBatches(root, resources, finishes)
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const partId: PanelId = `r${row}c${column}`
        const center = new Vector3(
          (column - (columns - 1) / 2) * pitchX,
          centerY,
          (row - (rows - 1) / 2) * pitchZ,
        )
        const index = parts.length
        parts.push({ id: partId, index, row, column, center })
        panelIndex.set(partId, index)
        addPanel(batches, layout, p.thickness, center, partId, support)
      }
    }
    const built = batches.flush()
    for (const mesh of Object.values(built)) meshes.add(mesh)
    const glass = built.glass
    for (const part of parts) glass.setColorAt(part.index, defaultColor)
    paint = (index, color) => glass.setColorAt(index, color)
    flushPaint = () => {
      if (glass.instanceColor) glass.instanceColor.needsUpdate = true
    }
    flushPaint()
    return { moduleCenter: new Vector3(0, centerY, 0) }
  })

  const getPanel = (ref: string | number): PanelPart | undefined => {
    const index = typeof ref === 'number' ? ref : panelIndex.get(ref)
    const part = index !== undefined && Number.isInteger(index) ? parts[index] : undefined
    return part && { ...part, center: part.center.clone() }
  }
  const getIndex = (ref: string | number) => {
    const part = getPanel(ref)
    if (!part) throw new ModelConfigError('panelId', 'Unknown panel: ' + ref)
    return part.index
  }
  const applyColor = (index: number, color: Color) => {
    if (!paint) throw new Error('Solar model has already been disposed')
    paint(index, color)
  }
  return {
    ...model,
    dispose() {
      model.dispose()
      meshes.clear()
      paint = flushPaint = undefined
    },
    panelCount: parts.length,
    getPanel,
    panelFromIntersection(hit: Intersection) {
      if (hit.instanceId === undefined || !meshes.has(hit.object)) return undefined
      const ids = hit.object.userData.partIds as readonly string[]
      return getPanel(ids[hit.instanceId])
    },
    setPanelColor(ref: PanelId | number, color: ColorRepresentation) {
      applyColor(getIndex(ref), new Color(color))
      flushPaint?.()
    },
    setPanelColors(changes: Iterable<readonly [PanelId | number, ColorRepresentation]>) {
      const pending = Array.from(
        changes,
        ([ref, color]) => [getIndex(ref), new Color(color)] as const,
      )
      for (const [index, color] of pending) applyColor(index, color)
      flushPaint?.()
    },
    resetPanelColors(ref?: PanelId | number) {
      if (ref !== undefined) applyColor(getIndex(ref), defaultColor)
      else for (const { index } of parts) applyColor(index, defaultColor)
      flushPaint?.()
    },
  }
}

/** Build a single module about the origin. When unmounted, its lowest corner sits on Y=0. */
export function createSolarPanel(
  options?: Partial<SolarPanelOptions>,
  id?: string,
): Model<SolarPanelOptions> {
  return generateSolarPanel(options, id)
}

export function generateSolarPanel(input?: unknown, id?: string): Model<SolarPanelOptions> {
  const p = resolveParameters(solarPanelParameters, input)
  const { object3D, config, bounds, anchors, dispose } = generate('solar-panel', p, id)
  return { object3D, config, bounds, anchors, dispose }
}

/** Build a regular, centered array with row/column IDs and instanced geometry. */
export function createSolarArray(
  options?: Partial<SolarArrayOptions>,
  id?: string,
): SolarArrayModel {
  return generateSolarArray(options, id)
}

export function generateSolarArray(input?: unknown, id?: string): SolarArrayModel {
  const p = resolveParameters(solarArrayParameters, input)
  return generate('solar-array', p, id)
}
