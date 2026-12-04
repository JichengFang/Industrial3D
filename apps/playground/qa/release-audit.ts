import {
  buildModel,
  createBatteryContainer,
  createCompactSubstation,
  createDcCharger,
  createFactory,
  createFence,
  createGuardhouse,
  createModelRegistry,
  createOffice,
  createParkingCanopy,
  createRoad,
  createScene,
  createSolarArray,
  createSolarCombiner,
  createSolarInverter,
  createSolarPanel,
  createStorageConverter,
  createTree,
  createWarehouse,
  type Model,
} from '@industrial3d/core'
import { createLogisticsCampus, createServiceYard } from '@industrial3d/examples'
import {
  BoxGeometry,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  REVISION,
  Scene,
  WebGLRenderer,
} from 'three'
import { createViewer, presets } from '../src/viewer'
import pressureCampus from '../../../examples/scenes/pressure-campus.json' with { type: 'json' }
import photovoltaicStation from '../../../examples/scenes/photovoltaic-station.json' with { type: 'json' }
import storageStation from '../../../examples/scenes/storage-station.json' with { type: 'json' }
import chargingStation from '../../../examples/scenes/charging-station.json' with { type: 'json' }
import { scenePreview } from './scene-preview'

async function measureModel<T extends Model>(create: () => T) {
  const host = document.querySelector<HTMLElement>('#stage')
  if (!host) throw new Error('Missing audit stage')
  let resolveFirstFrame: () => void = () => {}
  const firstFrame = new Promise<void>((resolve) => {
    resolveFirstFrame = resolve
  })
  const viewer = createViewer(
    host,
    () => resolveFirstFrame(),
    () => {},
    true,
  )
  try {
    viewer.applyAppearance(presets.light)
    const generationStart = performance.now()
    const model = create()
    const generationMs = performance.now() - generationStart
    viewer.setModel(model, true)
    await firstFrame
    await viewer.benchmark(30)
    const result = await viewer.benchmark(120)
    const canvas = host.querySelector('canvas')
    const context = canvas?.getContext('webgl2')
    if (!canvas || !context) throw new Error('Release audit requires a WebGL 2 canvas')
    return {
      ...result,
      model,
      generationMs,
      threeRevision: REVISION,
      width: context.drawingBufferWidth,
      height: context.drawingBufferHeight,
      dpr: canvas.width / canvas.clientWidth,
      antialias: context.getContextAttributes()?.antialias ?? false,
    }
  } finally {
    viewer.dispose()
  }
}

async function measureArray() {
  const { model, ...result } = await measureModel(() =>
    createSolarArray({ rows: 20, columns: 50 }, 'v01-pressure'),
  )
  return { ...result, modules: model.panelCount }
}

const siteScenarios = {
  factory: () => createFactory(),
  'solar-panel': () => createSolarPanel(),
  'solar-inverter': () => createSolarInverter(),
  'solar-combiner': () => createSolarCombiner(),
  'compact-substation': () => createCompactSubstation(),
  'battery-container': () => createBatteryContainer(),
  'storage-converter': () => createStorageConverter(),
  'dc-charger': () => createDcCharger(),
  office: () => createOffice(),
  warehouse: () => createWarehouse(),
  road: () => createRoad(),
  fence: () => createFence(),
  tree: () => createTree(),
  guardhouse: () => createGuardhouse(),
  'parking-canopy': () => createParkingCanopy(),
  'logistics-campus': () =>
    buildModel('logistics-campus', 'v02-campus', {}, (root, resources) => {
      const campus = resources.own(createLogisticsCampus())
      const gatehouse = resources.own(createGuardhouse({}, 'south-gatehouse'))
      const canopy = resources.own(
        createParkingCanopy({ bays: 7, bayWidth: 2.72 }, 'office-parking'),
      )
      gatehouse.object3D.position.set(7, 0, 22.3)
      canopy.object3D.position.set(26.32, 0, -1.45)
      root.add(campus.object3D, gatehouse.object3D, canopy.object3D)
      return {}
    }),
}

async function measureSite(scenario: keyof typeof siteScenarios) {
  const { model, ...result } = await measureModel(siteScenarios[scenario])
  return { ...result, type: model.config.type }
}

const energyStations = {
  'photovoltaic-station': photovoltaicStation,
  'storage-station': storageStation,
  'charging-station': chargingStation,
}

async function measureEnergyStation(station: keyof typeof energyStations) {
  const counts: Record<string, number> = {}
  let modules = 0
  const { model, ...result } = await measureModel(() => {
    const scene = createScene(energyStations[station], createModelRegistry())
    for (const { model: config } of scene.config.models) {
      counts[config.type] = (counts[config.type] ?? 0) + 1
      const device = scene.getModel(config.id)
      if (device && 'panelCount' in device) modules += Number(device.panelCount)
    }
    return scenePreview(scene)
  })
  return { ...result, station: model.config.id, counts, modules }
}

const createMountedWorkshop = () => createServiceYard({ rooftopWorkshop: true }, 'v03-workshop')

async function measureMountedWorkshop() {
  const { model, ...result } = await measureModel(createMountedWorkshop)
  return { ...result, preset: model.config.id }
}

const pressureJson = JSON.stringify(pressureCampus)
const createPressureCampus = () => createScene(pressureJson, createModelRegistry())

async function measurePressureCampus() {
  const counts = { buildings: 0, arrays: 0, modules: 0, trees: 0, roads: 0 }
  let bounds: number[] = []
  const { model, ...result } = await measureModel(() => {
    const scene = createPressureCampus()
    try {
      for (const { model: config } of scene.config.models) {
        switch (config.type) {
          case 'factory':
            counts.buildings++
            break
          case 'solar-array': {
            const array = scene.getModel(config.id)
            if (!array || !('panelCount' in array) || typeof array.panelCount !== 'number')
              throw new Error('Missing panel count for ' + config.id)
            counts.arrays++
            counts.modules += array.panelCount
            break
          }
          case 'tree':
            counts.trees++
            break
          case 'road':
            counts.roads++
            break
        }
      }
      bounds = [...scene.bounds.min, ...scene.bounds.max]
      return scenePreview(scene)
    } catch (error) {
      scene.dispose()
      throw error
    }
  })
  return { ...result, preset: model.config.id, ...counts, bounds }
}

type CycleFactory = (cycle: number) => Model
const foundationModels: CycleFactory[] = [
  (cycle) => createFactory({ roofType: cycle % 2 === 0 ? 'gable' : 'flat' }),
  (cycle) => createSolarPanel({ cellRows: cycle % 2 === 0 ? 12 : 14 }),
  (cycle) => createSolarArray({ rows: 3, columns: 6, cellRows: cycle % 2 === 0 ? 12 : 15 }),
]
const siteModels: CycleFactory[] = [
  (cycle) => createGuardhouse({ frontCanopy: cycle % 2 === 0 }),
  (cycle) => createParkingCanopy({ bays: cycle % 2 === 0 ? 1 : 16 }),
  (cycle) => createFence({ style: cycle % 2 === 0 ? 'solid' : 'picket' }),
  (cycle) => createOffice({ rooftopEquipment: cycle % 2 === 0 }),
  (cycle) => createRoad({ sidewalk: cycle % 2 === 0 }),
  (cycle) => createTree({ habit: cycle % 2 === 0 ? 'conifer' : 'deciduous' }),
  (cycle) => createWarehouse({ canopy: cycle % 2 === 0 }),
]

function cycleModels(create: readonly CycleFactory[], cycles = 100, cameraScale = 1) {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(640, 360, false)
  const scene = new Scene()
  const camera = new PerspectiveCamera(44, 640 / 360, 0.1, 250 * cameraScale)
  camera.position.set(31, 22, 39).multiplyScalar(cameraScale)
  camera.lookAt(0, 2, 0)
  scene.add(new HemisphereLight(0xf6fbff, 0x9d9690, 2.0))
  const sentinel = createSolarPanel({}, 'shared-resource-sentinel')
  sentinel.object3D.position.set(-3, 0, 0)
  const resources = () => ({ ...renderer.info.memory })
  const gl = renderer.getContext()
  const render = () => {
    renderer.render(scene, camera)
    gl.finish()
  }
  try {
    // Warm the renderer's own PBR tables independently of any SDK model.
    const probeGeometry = new BoxGeometry(1, 1, 1)
    const probeMaterial = new MeshStandardMaterial()
    const probe = new Mesh(probeGeometry, probeMaterial)
    scene.add(probe)
    try {
      render()
    } finally {
      probe.removeFromParent()
      probeGeometry.dispose()
      probeMaterial.dispose()
    }
    render()
    const rendererBaseline = resources()
    scene.add(sentinel.object3D)
    render()
    const baseline = resources()
    const baselineChildren = scene.children.length
    const peak = { ...baseline }
    const totals: Record<string, number> = {}
    let totalGenerationMs = 0
    for (let cycle = 0; cycle < cycles; cycle++) {
      const start = performance.now()
      const model = create[cycle % create.length](cycle)
      totalGenerationMs += performance.now() - start
      totals[model.config.type] = (totals[model.config.type] ?? 0) + 1
      try {
        scene.add(model.object3D)
        render()
        peak.geometries = Math.max(peak.geometries, renderer.info.memory.geometries)
        peak.textures = Math.max(peak.textures, renderer.info.memory.textures)
      } finally {
        model.dispose()
      }
      render()
      if (
        scene.children.length !== baselineChildren ||
        renderer.info.memory.geometries !== baseline.geometries ||
        renderer.info.memory.textures !== baseline.textures
      ) {
        throw new Error('Resource counts did not return to baseline after cycle ' + (cycle + 1))
      }
    }
    const final = resources()
    sentinel.dispose()
    render()
    return {
      totals,
      totalGenerationMs,
      rendererBaseline,
      baseline,
      peak,
      final,
      afterSentinelDisposal: resources(),
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
    }
  } finally {
    sentinel.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
}

declare global {
  interface Window {
    industrial3dReleaseAudit: {
      measureArray: typeof measureArray
      measureSite: typeof measureSite
      measureMountedWorkshop: typeof measureMountedWorkshop
      measurePressureCampus: typeof measurePressureCampus
      cycleModels: () => ReturnType<typeof cycleModels>
      cycleSiteModels: () => ReturnType<typeof cycleModels>
      cycleMountedWorkshop: () => ReturnType<typeof cycleModels>
      cyclePressureCampus: () => ReturnType<typeof cycleModels>
      cycleSolarInverters: () => ReturnType<typeof cycleModels>
      measureEnergyStation: typeof measureEnergyStation
      cycleEnergyEquipment: () => ReturnType<typeof cycleModels>
      cycleEnergyStations: () => ReturnType<typeof cycleModels>
    }
  }
}

window.industrial3dReleaseAudit = {
  measureArray,
  measureSite,
  measureMountedWorkshop,
  measurePressureCampus,
  cycleModels: () => cycleModels(foundationModels),
  cycleSiteModels: () => cycleModels(siteModels),
  cycleMountedWorkshop: () => cycleModels([createMountedWorkshop]),
  cyclePressureCampus: () => cycleModels([() => scenePreview(createPressureCampus())], 10, 8),
  cycleSolarInverters: () =>
    cycleModels([(cycle) => createSolarInverter({ dcInputs: 2 + (cycle % 7) })]),
  measureEnergyStation,
  cycleEnergyEquipment: () =>
    cycleModels([
      () => createSolarCombiner(),
      () => createCompactSubstation(),
      () => createBatteryContainer(),
      () => createStorageConverter(),
      (cycle) => createDcCharger({ connectors: cycle % 2 === 0 ? 'single' : 'dual' }),
    ]),
  cycleEnergyStations: () =>
    cycleModels(
      Object.values(energyStations).map(
        (source) => () => scenePreview(createScene(source, createModelRegistry())),
      ),
      12,
    ),
}
