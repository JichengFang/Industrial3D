import { createFactory, createSolarArray, createSolarPanel, type Model } from '@industrial3d/core'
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

async function measureArray() {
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
    const model = createSolarArray({ rows: 20, columns: 50 }, 'v01-pressure')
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
      modules: model.panelCount,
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

function cycleModels() {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(640, 360, false)
  const scene = new Scene()
  const camera = new PerspectiveCamera(44, 640 / 360, 0.1, 250)
  camera.position.set(31, 22, 39)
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
  const create: ((cycle: number) => Model)[] = [
    (cycle) => createFactory({ roofType: cycle % 2 === 0 ? 'gable' : 'flat' }),
    (cycle) => createSolarPanel({ cellRows: cycle % 2 === 0 ? 12 : 14 }),
    (cycle) => createSolarArray({ rows: 3, columns: 6, cellRows: cycle % 2 === 0 ? 12 : 15 }),
  ]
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
    for (let cycle = 0; cycle < 100; cycle++) {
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
    industrial3dReleaseAudit: { measureArray: typeof measureArray; cycleModels: typeof cycleModels }
  }
}

window.industrial3dReleaseAudit = { measureArray, cycleModels }
