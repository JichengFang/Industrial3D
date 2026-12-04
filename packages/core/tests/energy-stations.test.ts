import { Box3, Vector3 } from 'three'
import { expect, it } from 'vitest'
import charging from '../../../examples/scenes/charging-station.json'
import photovoltaic from '../../../examples/scenes/photovoltaic-station.json'
import storage from '../../../examples/scenes/storage-station.json'
import { createModelRegistry, createScene } from '../src/index.js'

const examples = [
  {
    config: photovoltaic,
    counts: { 'solar-array': 3, 'solar-combiner': 1, 'solar-inverter': 1, 'compact-substation': 1 },
    modules: 152,
  },
  {
    config: storage,
    counts: { 'battery-container': 2, 'storage-converter': 2, 'compact-substation': 1 },
    modules: 0,
  },
  { config: charging, counts: { 'dc-charger': 6, 'compact-substation': 1 }, modules: 0 },
]

it.each(examples)(
  'rebuilds $config.id with the built-in registry and existing mount contracts',
  ({ config, counts, modules }) => {
    const registry = createModelRegistry()
    const scene = createScene(JSON.stringify(config), registry)
    const reloaded = createScene(JSON.stringify(scene.captureConfig()), registry)
    try {
      for (const [type, count] of Object.entries(counts)) {
        expect(scene.config.models.filter(({ model }) => model.type === type)).toHaveLength(count)
      }
      let panels = 0
      for (const { model, mount } of scene.config.models) {
        const original = scene.getModel(model.id)
        const restored = reloaded.getModel(model.id)
        expect(restored?.config).toEqual(original?.config)
        expect(restored?.object3D.getWorldPosition(new Vector3()).toArray()).toEqual(
          original?.object3D.getWorldPosition(new Vector3()).toArray(),
        )
        if (original && 'panelCount' in original) panels += Number(original.panelCount)
        if (mount) {
          expect(restored?.object3D.parent?.name).toBe(mount.parentId)
        }
      }
      expect(panels).toBe(modules)
      // Euler angles recovered from matrices can differ at floating-point precision.
      expect(reloaded.bounds.min.distanceTo(scene.bounds.min)).toBeLessThan(1e-9)
      expect(reloaded.bounds.max.distanceTo(scene.bounds.max)).toBeLessThan(1e-9)
      const deviceBounds = Object.keys(counts).flatMap((type) =>
        scene.config.models
          .filter(({ model }) => model.type === type)
          .map(({ model }) => {
            const instance = scene.getModel(model.id)
            if (!instance) throw new Error('Missing station device ' + model.id)
            return new Box3().setFromObject(instance.object3D)
          }),
      )
      deviceBounds.forEach((bounds, index) => {
        expect(deviceBounds.slice(index + 1).some((other) => other.intersectsBox(bounds))).toBe(
          false,
        )
      })
    } finally {
      reloaded.dispose()
      scene.dispose()
    }
  },
)
