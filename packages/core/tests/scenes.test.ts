import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  buildModel,
  createModelRegistry,
  createScene,
  defineParameters,
  parseSceneConfig,
  type SceneModelConfig,
} from '../src/index.js'
import serviceYard from '../../../examples/scenes/service-yard.json' with { type: 'json' }

const entry = (type: string, id: string): SceneModelConfig => ({
  model: { version: 1, type, id, parameters: {} },
})
const scene = (models: readonly SceneModelConfig[]) => ({ version: 1, id: 'test-yard', models })

describe('scene JSON', () => {
  it('loads the example and restores its resolved config, placements and bounds', () => {
    const registry = createModelRegistry()
    const first = createScene(JSON.stringify(serviceYard), registry)
    const restored = createScene(JSON.stringify(first.config), registry)
    try {
      expect(first.object3D.children).toHaveLength(6)
      expect(first.getModel('access-road')?.config.parameters.lanes).toBe(2)
      expect(first.getModel('verge-west')?.object3D.scale.toArray()).toEqual([0.82, 0.82, 0.82])
      const booth = first.getModel('entry-booth')
      expect(booth?.object3D.position.toArray()).toEqual([12, 0, 9.6])
      expect(booth?.object3D.rotation.y).toBeCloseTo(Math.PI / 2)
      expect(restored.config).toEqual(first.config)
      expect(restored.bounds).toEqual(first.bounds)
      expect(first.bounds.containsPoint(new Vector3(-8, 0, -14))).toBe(true)
      expect(first.getModel('missing')).toBeUndefined()
    } finally {
      first.dispose()
      restored.dispose()
    }
  })

  it('rejects invalid envelopes, duplicate IDs and malformed transforms with their paths', () => {
    const booth = entry('guardhouse', 'entry-booth')
    expect(() => parseSceneConfig('{')).toThrow('configuration: Invalid JSON')
    expect(() => parseSceneConfig({ ...scene([]), version: 2 })).toThrow('version:')
    expect(() => parseSceneConfig({ ...scene([]), id: '' })).toThrow('id:')
    expect(() => parseSceneConfig(scene([booth, booth]))).toThrow('models[1].model.id:')
    expect(() => parseSceneConfig(scene([{ ...booth, transform: { scale: [1, 0, 1] } }]))).toThrow(
      'models[0].transform.scale:',
    )
    expect(() =>
      parseSceneConfig(scene([{ ...booth, transform: { rotation: [0, Infinity, 0] } }])),
    ).toThrow('models[0].transform.rotation:')
    expect(() =>
      parseSceneConfig({ ...scene([]), models: [{ ...booth, transform: { offset: [0, 0, 1] } }] }),
    ).toThrow('models[0].transform.offset:')
    expect(() =>
      parseSceneConfig({
        ...scene([]),
        models: [{ ...booth, model: { ...booth.model, version: 2 } }],
      }),
    ).toThrow('models[0].model.version:')
    expect(() =>
      createScene(
        scene([{ model: { ...booth.model, parameters: { width: -1 } } }]),
        createModelRegistry(),
      ),
    ).toThrow('models[0].model.width:')
  })

  it('composes custom models and releases them both on rollback and on disposal', () => {
    const disposeGeometry = vi.fn()
    const registry = createModelRegistry().register({
      type: 'test-block',
      parameters: defineParameters({}),
      create: (_input, id) =>
        buildModel('test-block', id, {}, (root, resources) => {
          const geometry = resources.own(new BoxGeometry(2, 2, 4))
          geometry.addEventListener('dispose', disposeGeometry)
          root.add(new Mesh(geometry, resources.own(new MeshStandardMaterial())))
          return {}
        }),
    })
    const box = entry('test-block', 'test-box')
    expect(() => createScene(scene([box, entry('missing', 'bad')]), registry)).toThrow(
      'models[1].model.type: Unregistered model:',
    )
    expect(disposeGeometry).toHaveBeenCalledOnce()

    const generated = createScene(
      scene([
        { ...box, transform: { position: [8, 2, 10], rotation: [0, 90, 0], scale: [2, 1, 1] } },
      ]),
      registry,
    )
    const parent = new Group()
    const other = new Group()
    parent.add(generated.object3D, other)
    try {
      expect(generated.bounds.min.x).toBeCloseTo(6)
      expect(generated.bounds.max.z).toBeCloseTo(12)
      expect(generated.bounds.min.y).toBeCloseTo(1)
      generated.dispose()
      generated.dispose()
      expect(parent.children).toEqual([other])
      expect(generated.getModel('test-box')).toBeUndefined()
      expect(disposeGeometry).toHaveBeenCalledTimes(2)
    } finally {
      generated.dispose()
    }
  })
})
