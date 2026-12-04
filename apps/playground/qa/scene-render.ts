import { createModelRegistry, createScene } from '@industrial3d/core'
import { createViewer, presets, type RenderStats } from '../src/viewer'
import { scenePreview } from './scene-preview'

const host = document.querySelector<HTMLElement>('#stage')
if (!host) throw new Error('Missing scene render stage')
const registry = createModelRegistry()
let onFrame: ((stats: RenderStats) => void) | undefined
const viewer = createViewer(
  host,
  (stats) => onFrame?.(stats),
  () => {},
  true,
)
viewer.applyAppearance(presets.light)

// The batch runner awaits both the frame and its capture before loading another scene.
async function renderScene(source: string) {
  if (onFrame) throw new Error('A scene is already rendering')
  const scene = createScene(source, registry)
  if (scene.bounds.isEmpty()) {
    scene.dispose()
    throw new Error('The scene has no renderable geometry')
  }
  let timeout: ReturnType<typeof setTimeout> | undefined
  const frame = new Promise<RenderStats>((resolve, reject) => {
    onFrame = resolve
    timeout = setTimeout(() => reject(new Error('Timed out waiting for the WebGL frame')), 15_000)
  })
  try {
    viewer.setModel(scenePreview(scene), true)
    return { id: scene.config.id, ...(await frame) }
  } catch (error) {
    scene.dispose()
    throw error
  } finally {
    clearTimeout(timeout)
    onFrame = undefined
  }
}

declare global {
  interface Window {
    industrial3dSceneRender: typeof renderScene
  }
}

window.industrial3dSceneRender = renderScene
window.addEventListener('pagehide', () => viewer.dispose(), { once: true })
