import { Group, InstancedMesh, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  createFence,
  createModelRegistry,
  createOffice,
  createRoad,
  createTree,
  createWarehouse,
} from '../src/index.js'

function instances(root: Group, name: string): InstancedMesh {
  const mesh = root.getObjectByName(name)
  if (!(mesh instanceof InstancedMesh)) throw new Error('Missing instance batch: ' + name)
  return mesh
}

describe('v0.2 architecture', () => {
  it('builds office facade stories and preserves the lobby and roof anchors', () => {
    const options = { length: 22, width: 12, floors: 5, floorHeight: 3.2 }
    const withPlant = createOffice(options)
    const bare = createOffice({ ...options, rooftopEquipment: false })
    expect(withPlant.bounds.min.y).toBeCloseTo(0)
    expect(withPlant.anchors.entrance.toArray()).toEqual([0, 0.13, 6])
    expect(withPlant.anchors.roof.y).toBeCloseTo(16.25)
    expect(bare.bounds.max.y).toBeCloseTo(16.615)
    expect(withPlant.bounds.max.y).toBeGreaterThan(bare.bounds.max.y)
    expect(instances(bare.object3D, 'band').userData.partIds).toContain('front/floor/4')
    withPlant.dispose()
    bare.dispose()
  })

  it('validates warehouse loading geometry and gives each dock a deterministic anchor', () => {
    expect(() => createWarehouse({ length: 18, docks: 6 })).toThrow('docks:')
    const warehouse = createWarehouse({ length: 35, width: 16, docks: 4, canopy: false })
    expect(warehouse.bounds.min.y).toBeCloseTo(0)
    expect(warehouse.anchors['dock/0'].toArray()).toEqual([-11.625, 1.02, 8])
    expect(warehouse.anchors['dock/3'].x).toBeCloseTo(11.625)
    expect(Object.keys(warehouse.anchors).filter((key) => key.startsWith('dock/'))).toHaveLength(4)
    expect(instances(warehouse.object3D, 'door').userData.partIds).toEqual([
      'dock/0/door',
      'dock/1/door',
      'dock/2/door',
      'dock/3/door',
    ])
    warehouse.dispose()
  })
})

describe('infrastructure and landscape', () => {
  it('uses deck-height endpoints and expands road width for sidewalks', () => {
    const road = createRoad({
      length: 25,
      lanes: 3,
      laneWidth: 3.2,
      shoulderWidth: 0.6,
      sidewalkWidth: 1.4,
    })
    const service = createRoad({ length: 25, lanes: 1, sidewalk: false, crossing: false })
    expect(road.anchors.start.toArray()).toEqual([-12.5, 0, 0])
    expect(road.anchors.end.toArray()).toEqual([12.5, 0, 0])
    expect(road.bounds.getSize(new Vector3()).z).toBeCloseTo(13.6)
    expect(instances(road.object3D, 'paint').userData.partIds).toContain('crosswalk/0')
    expect(service.object3D.getObjectByName('sidewalk')).toBeUndefined()
    expect(instances(service.object3D, 'paint').userData.partIds).toEqual(['edge', 'edge'])
    road.dispose()
    service.dispose()
  })

  it('places gate anchors and checks that the gate fits the fence run', () => {
    expect(() => createFence({ length: 4, gateWidth: 3 })).toThrow('gateWidth:')
    const gate = createFence({ length: 17, gateWidth: 4 })
    const wall = createFence({ length: 17, style: 'solid', gate: false })
    expect(gate.anchors.start.x).toBe(-8.5)
    expect(gate.anchors.end.x).toBe(8.5)
    expect(gate.anchors.gate.toArray()).toEqual([0, 0, 0])
    expect(instances(gate.object3D, 'picket').userData.partIds).toContain('gate/left/picket/0')
    expect(wall.anchors.gate).toBeUndefined()
    expect(wall.object3D.getObjectByName('picket')).toBeUndefined()
    expect(instances(wall.object3D, 'wall').userData.partIds).toContain('left/bay/0/panel')
    gate.dispose()
    wall.dispose()
  })

  it('generates deterministic foliage and a top anchor for both tree forms', () => {
    const trees = [
      createTree({ seed: 43 }),
      createTree({ seed: 43 }),
      createTree({ seed: 71 }),
      createTree({ habit: 'conifer', height: 8 }),
    ]
    const [first, same, changed, conifer] = trees.map((model) => instances(model.object3D, 'crown'))
    expect(first.instanceMatrix.array).toEqual(same.instanceMatrix.array)
    expect(first.instanceColor?.array).toEqual(same.instanceColor?.array)
    expect(first.instanceMatrix.array).not.toEqual(changed.instanceMatrix.array)
    expect(conifer.count).toBe(5)
    for (const model of trees) {
      expect(model.bounds.min.y).toBeCloseTo(0)
      expect(model.bounds.max.y).toBeCloseTo(model.anchors.top.y, 4)
      model.dispose()
    }
  })

  it('shares the asphalt aggregate texture until the last road is disposed', () => {
    const first = createRoad()
    const second = createRoad({ length: 90 })
    function asphalt(root: Group) {
      const mesh = root.getObjectByName('surface')
      if (!(mesh instanceof Mesh) || !(mesh.material instanceof MeshStandardMaterial)) {
        throw new Error('Missing road surface')
      }
      if (!mesh.material.map) throw new Error('Missing aggregate texture')
      return mesh.material.map
    }
    const shared = asphalt(first.object3D)
    const disposed = vi.fn()
    shared.addEventListener('dispose', disposed)
    expect(asphalt(second.object3D)).toBe(shared)
    first.dispose()
    expect(disposed).not.toHaveBeenCalled()
    second.dispose()
    expect(disposed).toHaveBeenCalledOnce()
  })

  it.each(['office', 'warehouse', 'road', 'fence', 'tree'])(
    'round-trips %s through the v1 registry',
    (type) => {
      const registry = createModelRegistry()
      const model = registry.create({ version: 1, type, id: 'site-element', parameters: {} })
      const restored = registry.create(JSON.stringify(model.config))
      expect(restored.config).toEqual(model.config)
      expect(restored.bounds).toEqual(model.bounds)
      model.dispose()
      restored.dispose()
    },
  )
})
