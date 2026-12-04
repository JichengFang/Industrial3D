import type { IndustrialScene, Model } from '@industrial3d/core'

export function scenePreview(scene: IndustrialScene): Model {
  return {
    object3D: scene.object3D,
    bounds: scene.bounds,
    config: { version: 1, type: 'scene-json', id: scene.config.id, parameters: {} },
    anchors: {},
    dispose: () => scene.dispose(),
  }
}
