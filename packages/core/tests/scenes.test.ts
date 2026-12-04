import { BoxGeometry, Euler, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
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
import rooftopWorkshop from '../../../examples/scenes/rooftop-workshop.json' with { type: 'json' }

const entry = (type: string, id: string): SceneModelConfig => ({
  model: { version: 1, type, id, parameters: {} },
})
const scene = (models: readonly SceneModelConfig[]) => ({ version: 1, id: 'test-yard', models })
const anchorMount = (parentId: string, targetAnchor = 'ground') =>
  ({ type: 'anchor', parentId, targetAnchor }) as const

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

describe('scene mounts', () => {
  it('loads a portable workshop with roof and road mounts and preserves them on reload', () => {
    const registry = createModelRegistry()
    const first = createScene(rooftopWorkshop, registry)
    const restored = createScene(JSON.stringify(first.config), registry)
    try {
      const hall = first.getModel('workshop')!
      const array = first.getModel('workshop-array')!
      const road = first.getModel('workshop-road')!
      const tree = first.getModel('west-verge')!
      expect(first.object3D.children).toHaveLength(3)
      expect(array.object3D.parent).toBe(hall.object3D)
      expect(array.object3D.position.toArray()).toEqual([1.5, hall.anchors.roofDeck.y, -0.7])
      expect(tree.object3D.parent).toBe(road.object3D)
      expect(tree.object3D.getWorldPosition(new Vector3()).toArray()).toEqual([-23, 0, 9])
      expect(restored.config).toEqual(first.config)
      expect(restored.bounds).toEqual(first.bounds)
      expect(restored.getModel('workshop-array')?.object3D.parent).toBe(
        restored.getModel('workshop')?.object3D,
      )
      first.dispose()
      expect(array.object3D.parent).toBeNull()
      expect(tree.object3D.parent).toBeNull()
      expect(first.getModel('workshop-array')).toBeUndefined()
    } finally {
      first.dispose()
      restored.dispose()
    }
  })

  it('aligns a rotated, scaled source anchor in a multi-level parent hierarchy', () => {
    const child: SceneModelConfig = {
      ...entry('road', 'branch'),
      transform: { position: [2, 1, -3], rotation: [0, 90, 0], scale: [0.5, 1, 2] },
      mount: { ...anchorMount('main-road', 'end'), sourceAnchor: 'start' },
    }
    const result = createScene(
      scene([
        { ...entry('tree', 'end-tree'), mount: anchorMount('branch', 'end') },
        child,
        {
          ...entry('road', 'main-road'),
          transform: { position: [12, 1, 8], rotation: [0, 35, 0], scale: [2, 1, 0.75] },
        },
      ]),
      createModelRegistry(),
    )
    try {
      const branch = result.getModel('branch')!
      const main = result.getModel('main-road')!
      const tree = result.getModel('end-tree')!
      const target = main.object3D.localToWorld(main.anchors.end.clone().add(new Vector3(2, 1, -3)))
      const source = branch.object3D.localToWorld(branch.anchors.start.clone())
      expect(source.distanceTo(target)).toBeCloseTo(0)
      expect(tree.object3D.parent).toBe(branch.object3D)
      expect(tree.object3D.getWorldPosition(new Vector3())).toEqual(
        branch.object3D.localToWorld(branch.anchors.end.clone()),
      )
      expect(result.bounds.containsPoint(source)).toBe(true)
    } finally {
      result.dispose()
    }
  })

  it('rejects invalid mount fields, missing parents and cycles before generating models', () => {
    const first = entry('tree', 'first')
    const second = entry('tree', 'second')
    expect(() => parseSceneConfig(scene([{ ...first, mount: anchorMount('missing') }]))).toThrow(
      'models[0].mount.parentId: Unknown model: missing',
    )
    expect(() => parseSceneConfig(scene([{ ...first, mount: anchorMount('first') }]))).toThrow(
      'models[0].mount.parentId: Mounts must not form a cycle',
    )
    expect(() =>
      parseSceneConfig(
        scene([
          { ...first, mount: anchorMount('second') },
          { ...second, mount: anchorMount('first') },
        ]),
      ),
    ).toThrow('models[0].mount.parentId: Mounts must not form a cycle')
    expect(() =>
      parseSceneConfig(scene([{ ...first, mount: anchorMount('second', ' ') }, second])),
    ).toThrow('models[0].mount.targetAnchor:')
    expect(() =>
      parseSceneConfig({
        ...scene([]),
        models: [{ ...first, mount: { type: 'invalid', parentId: 'second' } }],
      }),
    ).toThrow('models[0].mount.type:')
  })

  it('reports missing anchors and rolls back every generated model on a late mount failure', () => {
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
    const parent = entry('test-block', 'parent')
    const child = { ...entry('test-block', 'child'), mount: anchorMount('parent') }
    const invalid = entry('test-block', 'invalid')
    expect(() =>
      createScene(
        scene([child, parent, { ...invalid, mount: anchorMount('parent', 'constructor') }]),
        registry,
      ),
    ).toThrow('models[2].mount.targetAnchor:')
    expect(disposeGeometry).toHaveBeenCalledTimes(3)
    expect(() =>
      createScene(
        scene([
          child,
          parent,
          { ...invalid, mount: { ...anchorMount('parent'), sourceAnchor: 'missing' } },
        ]),
        registry,
      ),
    ).toThrow('models[2].mount.sourceAnchor:')
    expect(disposeGeometry).toHaveBeenCalledTimes(6)
  })

  it('constrains solar mounts to a flat factory roof and checks local clearances', () => {
    const registry = createModelRegistry()
    const factory = entry('factory', 'hall')
    const flat = { model: { ...factory.model, parameters: { roofType: 'flat' } } }
    const array: SceneModelConfig = {
      ...entry('solar-array', 'array'),
      mount: { type: 'solar-roof', parentId: 'hall' },
    }
    expect(() => parseSceneConfig(scene([array, entry('warehouse', 'hall')]))).toThrow(
      'models[0].mount: Solar roof mounting requires a solar array and factory',
    )
    expect(() => createScene(scene([array, factory]), registry)).toThrow(
      'models[0].mount: Roof mounting requires a flat rectangular deck',
    )
    expect(() =>
      createScene(scene([{ ...array, transform: { position: [40, 0, 0] } }, flat]), registry),
    ).toThrow('models[0].mount: The array exceeds the clear rectangular roof deck')
    expect(() =>
      parseSceneConfig(
        scene([{ ...array, mount: { type: 'solar-roof', parentId: 'hall', margin: -1 } }, flat]),
      ),
    ).toThrow('models[0].mount.margin:')
    expect(() =>
      parseSceneConfig(scene([{ ...array, transform: { position: [0, 1, 0] } }, flat])),
    ).toThrow('models[0].transform.position:')
    expect(() =>
      parseSceneConfig(scene([{ ...array, transform: { rotation: [0, 90, 0] } }, flat])),
    ).toThrow('models[0].transform.rotation:')
    expect(() =>
      parseSceneConfig(scene([{ ...array, transform: { scale: [2, 1, 1] } }, flat])),
    ).toThrow('models[0].transform.scale:')
  })
})

describe('capturing edited scene transforms', () => {
  it('restores local transforms, anchor offsets and roof placements from portable JSON', () => {
    const registry = createModelRegistry()
    const first = createScene(rooftopWorkshop, registry)
    const embedding = new Group()
    embedding.position.set(50, 12, -16)
    embedding.add(first.object3D)
    first.object3D.rotation.y = 0.5
    const hall = first.getModel('workshop')!.object3D
    const tree = first.getModel('west-verge')!.object3D
    const array = first.getModel('workshop-array')!.object3D
    const canopy = first.getModel('visitor-canopy')!.object3D
    try {
      hall.position.set(9, 1, -12)
      hall.quaternion.setFromEuler(new Euler(0.31, Math.PI / 2 - 0.00003, 0.27))
      hall.scale.set(1.2, 1, 0.9)
      array.position.x += 1.25
      tree.rotation.set(0.25, -0.6, 0.1, 'ZYX')
      tree.position.z += 2
      tree.scale.setScalar(0.85)
      canopy.rotation.set(0.1, -0.5, 0.2)

      const captured = first.captureConfig()
      expect(
        captured.models.find(({ model }) => model.id === 'workshop-array')?.transform
          ?.position?.[1],
      ).toBe(0)
      expect(
        first.config.models.find(({ model }) => model.id === 'workshop')?.transform?.position,
      ).not.toEqual([9, 1, -12])
      const revived = createScene(JSON.stringify(captured), registry)
      try {
        for (const item of captured.models) {
          const live = first.getModel(item.model.id)!.object3D
          const loaded = revived.getModel(item.model.id)!.object3D
          expect(live.position.distanceTo(loaded.position)).toBeCloseTo(0, 9)
          expect(live.scale.distanceTo(loaded.scale)).toBeCloseTo(0, 9)
          expect(live.quaternion.angleTo(loaded.quaternion)).toBeLessThan(1e-7)
        }
        expect(revived.object3D.rotation.y).toBe(0)
        expect(revived.getModel('workshop-array')?.object3D.parent).toBe(
          revived.getModel('workshop')?.object3D,
        )
        expect(revived.getModel('west-verge')?.object3D.parent).toBe(
          revived.getModel('workshop-road')?.object3D,
        )
      } finally {
        revived.dispose()
      }
    } finally {
      first.dispose()
    }
  })

  it('preserves a non-origin source anchor when saving an edited local transform', () => {
    const registry = createModelRegistry()
    const first = createScene(
      scene([
        entry('road', 'main'),
        {
          ...entry('road', 'branch'),
          mount: { ...anchorMount('main', 'end'), sourceAnchor: 'start' },
        },
      ]),
      registry,
    )
    try {
      const branch = first.getModel('branch')!.object3D
      branch.position.set(5, 1, 7)
      branch.quaternion.setFromEuler(new Euler(-0.75, Math.PI / 2, 0.2))
      branch.scale.set(1.3, 0.95, 0.8)
      const revived = createScene(JSON.stringify(first.captureConfig()), registry)
      try {
        const loaded = revived.getModel('branch')!.object3D
        expect(loaded.position.distanceTo(branch.position)).toBeCloseTo(0, 9)
        expect(loaded.quaternion.angleTo(branch.quaternion)).toBeLessThan(1e-7)
      } finally {
        revived.dispose()
      }
    } finally {
      first.dispose()
    }
  })

  it('rejects unrepresentable edits and still captures a corrected scene', () => {
    const result = createScene(rooftopWorkshop, createModelRegistry())
    try {
      const array = result.getModel('workshop-array')!.object3D
      const original = array.position.clone()
      array.position.y += 1
      expect(() => result.captureConfig()).toThrow('models[0].transform.position:')
      array.position.copy(original)
      array.position.x = 100
      expect(() => result.captureConfig()).toThrow('models[0].mount: The array exceeds')
      array.position.copy(original)
      array.scale.x = 2
      expect(() => result.captureConfig()).toThrow('models[0].transform.scale:')
      array.scale.x = 1
      array.rotation.y = 0.25
      expect(() => result.captureConfig()).toThrow('models[0].transform.rotation:')
      array.rotation.y = Math.PI * 2
      expect(result.captureConfig().models[0].transform?.rotation).toEqual([0, 0, 0])

      const hall = array.parent!
      result.object3D.add(array)
      expect(() => result.captureConfig()).toThrow('models[0]: The model hierarchy changed')
      hall.add(array)
      hall.matrixAutoUpdate = false
      expect(() => result.captureConfig()).toThrow('models[1].transform:')
      hall.matrixAutoUpdate = true
      hall.quaternion.set(0, 0, 0, 2)
      expect(() => result.captureConfig()).toThrow('models[1].transform.rotation:')
      hall.quaternion.identity()
      hall.scale.x = 0
      expect(() => result.captureConfig()).toThrow('models[1].transform.scale:')
      hall.scale.x = 1
      expect(result.captureConfig().id).toBe(rooftopWorkshop.id)
    } finally {
      result.dispose()
    }
    expect(() => result.captureConfig()).toThrow('configuration: The scene has been disposed')
  })
})
