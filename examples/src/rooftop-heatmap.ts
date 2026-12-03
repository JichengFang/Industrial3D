import {
  buildModel,
  createFactory,
  createSolarArray,
  defineParameters,
  mountSolarArray,
  resolveParameters,
  type ModelGenerator,
  type PanelId,
} from '@industrial3d/core'
import { Color } from 'three'

const parameters = defineParameters({})
export const rooftopPanelIds = ['r0c0', 'r0c1', 'r0c2', 'r1c0', 'r1c1', 'r1c2'] as const
export const rooftopPowerLimit = 500
export const rooftopPowerPalette = { low: '#2293d2', high: '#ee572e', missing: '#9296a0' }
const fixture = [
  ['r0c0', 100],
  ['r0c1', 400],
  ['r0c2', 0],
  ['r1c0', 300],
  ['r1c1', 500],
  ['r1c2', null],
] as const

export function createRooftopHeatmap(input?: unknown, id?: string) {
  let array!: ReturnType<typeof createSolarArray>
  const scene = buildModel(
    'rooftop-heatmap',
    id,
    resolveParameters(parameters, input),
    (root, resources) => {
      const factory = resources.own(
        createFactory({ roofType: 'flat', length: 14, width: 10, height: 3.6 }, 'demo-factory'),
      )
      array = resources.own(
        createSolarArray({ rows: 2, columns: 3, tilt: 13, rowGap: 0.35 }, 'demo-array'),
      )
      mountSolarArray(factory, array, { margin: 0.65 })
      root.add(factory.object3D)
      return {}
    },
  )
  let readings = new Map<PanelId, number | null>(fixture)
  let enabled = false

  function renderColors() {
    if (!enabled) {
      array.resetPanelColors()
      return
    }
    const low = new Color(rooftopPowerPalette.low)
    const high = new Color(rooftopPowerPalette.high)
    array.setPanelColors(
      rooftopPanelIds.map((panelId) => {
        const watts = readings.get(panelId)
        const color =
          watts == null
            ? rooftopPowerPalette.missing
            : low.clone().lerp(high, Math.min(1, watts / rooftopPowerLimit))
        return [panelId, color] as const
      }),
    )
  }

  return {
    ...scene,
    array,
    powerFor(panelId: PanelId) {
      return readings.get(panelId) ?? null
    },
    setPowerReadings(snapshot: Iterable<readonly [PanelId, number | null]>) {
      const next = new Map<PanelId, number | null>()
      for (const [panelId, watts] of snapshot) {
        if (!array.getPanel(panelId) || next.has(panelId)) {
          throw new RangeError('Unknown or duplicate panel: ' + panelId)
        }
        if (watts !== null && (!Number.isFinite(watts) || watts < 0)) {
          throw new RangeError('Invalid power: ' + panelId)
        }
        next.set(panelId, watts)
      }
      readings = next
      if (enabled) renderColors()
    },
    showHeatmap(show: boolean) {
      enabled = show
      renderColors()
    },
  }
}

export type RooftopHeatmapModel = ReturnType<typeof createRooftopHeatmap>

export const rooftopHeatmapGenerator: ModelGenerator = {
  type: 'rooftop-heatmap',
  parameters,
  create: createRooftopHeatmap,
}
