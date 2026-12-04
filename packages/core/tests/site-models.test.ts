import { Box3, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  createFence,
  createGuardhouse,
  createModelRegistry,
  createOffice,
  createParkingCanopy,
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

  it('accepts exact warehouse spacing and rejects a shorter run', () => {
    const options = { length: 40.5, docks: 10, dockWidth: 2.6 }
    const warehouse = createWarehouse(options)
    try {
      expect(warehouse.anchors['dock/9'].x).toBeCloseTo(16.425)
      expect(() => createWarehouse({ ...options, length: 40.49 })).toThrow('docks:')
    } finally {
      warehouse.dispose()
    }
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

  it('uses the pavement as the only upward-facing surface within the roadbed', () => {
    const road = createRoad({ sidewalk: false })
    try {
      const bed = road.object3D.getObjectByName('roadbed')
      expect(bed).toBeInstanceOf(Mesh)
      if (!(bed instanceof Mesh)) throw new Error('Missing roadbed')
      const { normal } = bed.geometry.attributes
      const indices = Array.from(bed.geometry.getIndex()!.array)
      expect(indices).toHaveLength(30)
      expect(indices.every((index) => normal.getY(index) <= 0)).toBe(true)
      expect(road.bounds.min.y).toBeCloseTo(-0.201)
    } finally {
      road.dispose()
    }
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

  it('accepts a gate with exactly 0.75 m of fence on either side', () => {
    const options = { length: 4.01, gateWidth: 2.35 }
    const fence = createFence(options)
    try {
      expect(fence.anchors.gate.toArray()).toEqual([0, 0, 0])
      expect(() => createFence({ ...options, length: 4 })).toThrow('gateWidth:')
    } finally {
      fence.dispose()
    }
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

  it.each(['office', 'warehouse', 'road', 'fence', 'tree', 'guardhouse', 'parking-canopy'])(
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

describe('gatehouse and steel parking canopy', () => {
  it('applies the roof color to the fascia and roof skin', () => {
    const booth = createGuardhouse({ roofColor: '#a0907c' })
    try {
      const roof = instances(booth.object3D, 'roof')
      expect(roof.userData.partIds).toEqual(['roof/fascia', 'roof/skin'])
      expect((roof.material as MeshStandardMaterial).color.getHexString()).toBe('a0907c')
    } finally {
      booth.dispose()
    }
  })

  it('anchors the front openings and includes the canopy overhang in guardhouse bounds', () => {
    const compact = { length: 3.2, width: 2.5, height: 2.5 }
    const booth = createGuardhouse(compact)
    const bare = createGuardhouse({ ...compact, frontCanopy: false })
    try {
      expect(booth.bounds.min.y).toBeCloseTo(0)
      expect(booth.bounds.max.y).toBeCloseTo(2.71)
      expect(booth.bounds.max.z).toBeCloseTo(2.07)
      expect(bare.bounds.max.z).toBeCloseTo(1.46)
      expect(booth.anchors.entrance.x).toBeCloseTo(0.95)
      expect(booth.anchors.entrance.y).toBe(0.14)
      expect(booth.anchors.entrance.z).toBe(1.25)
      expect(booth.anchors.serviceWindow.z).toBeCloseTo(1.25)
      expect(booth.anchors.serviceWindow.y).toBeCloseTo(1.04)
      expect(instances(booth.object3D, 'glass').userData.partIds).toEqual(
        instances(bare.object3D, 'glass').userData.partIds,
      )
      expect(instances(booth.object3D, 'glass').userData.partIds).toContain('front/service-glass')
    } finally {
      booth.dispose()
      bare.dispose()
    }
  })

  it.each([
    { bays: 1, bayWidth: 2.4, depth: 4, pitch: 3, clearance: 1.9 },
    { bays: 16, bayWidth: 4, depth: 7, pitch: 12, clearance: 3.5 },
  ])('keeps $bays parking bays open and the roof framing above clearance', (options) => {
    const canopy = createParkingCanopy(options)
    const { bays, bayWidth, clearance } = options
    try {
      expect(canopy.bounds.min.y).toBeCloseTo(0)
      expect(canopy.bounds.max.x).toBeCloseTo((bays * bayWidth + 0.48) / 2)
      expect(canopy.anchors['bay/0'].x).toBeCloseTo((-(bays - 1) * bayWidth) / 2)
      expect(canopy.anchors['bay/0'].y).toBe(0)
      expect(canopy.anchors['bay/0'].z).toBe(0)
      expect(canopy.anchors['bay/' + (bays - 1)].x).toBeCloseTo(((bays - 1) * bayWidth) / 2)
      expect(Object.keys(canopy.anchors)).toHaveLength(bays + 1)

      const steel = instances(canopy.object3D, 'steel')
      const parts = steel.userData.partIds as string[]
      expect(steel.count).toBe(3 * (bays + 1))
      const transform = new Matrix4()
      const box = new Box3(new Vector3(-0.5, -0.5, -0.5), new Vector3(0.5, 0.5, 0.5))
      for (const [index, part] of parts.entries()) {
        steel.getMatrixAt(index, transform)
        const bounds = box.clone().applyMatrix4(transform)
        if (part.endsWith('/column')) expect(bounds.max.z).toBeLessThan(0)
        else expect(bounds.min.y).toBeGreaterThan(clearance)
      }
      const roof = instances(canopy.object3D, 'roof')
      roof.getMatrixAt(0, transform)
      expect(new Vector3(0, 0, 0.5).applyMatrix4(transform).y).toBeGreaterThan(
        new Vector3(0, 0, -0.5).applyMatrix4(transform).y,
      )
    } finally {
      canopy.dispose()
    }
  })

  it('validates typed and JSON parameters', () => {
    expect(() => createGuardhouse({ length: 2 })).toThrow('length:')
    expect(() => createParkingCanopy({ bays: 1.5 })).toThrow('bays:')
    const registry = createModelRegistry()
    expect(() =>
      registry.create(
        '{"version":1,"type":"guardhouse","id":"gate","parameters":{"frontCanopy":"true"}}',
      ),
    ).toThrow('frontCanopy:')
    expect(() =>
      registry.create(
        '{"version":1,"type":"parking-canopy","id":"parking","parameters":{"pitch":13}}',
      ),
    ).toThrow('pitch:')
  })

  it('releases owned meshes and materials while leasing boxes to the remaining model', () => {
    const booth = createGuardhouse()
    const canopy = createParkingCanopy()
    const parent = new Group()
    parent.add(booth.object3D, canopy.object3D)
    const wall = instances(booth.object3D, 'wall')
    const material = wall.material as MeshStandardMaterial
    const meshDisposed = vi.fn()
    const materialDisposed = vi.fn()
    const geometryDisposed = vi.fn()
    wall.addEventListener('dispose', meshDisposed)
    material.addEventListener('dispose', materialDisposed)
    wall.geometry.addEventListener('dispose', geometryDisposed)
    try {
      expect(instances(canopy.object3D, 'steel').geometry).toBe(wall.geometry)
      booth.dispose()
      booth.dispose()
      expect(parent.children).toEqual([canopy.object3D])
      expect(meshDisposed).toHaveBeenCalledOnce()
      expect(materialDisposed).toHaveBeenCalledOnce()
      expect(geometryDisposed).not.toHaveBeenCalled()
      canopy.dispose()
      expect(parent.children).toHaveLength(0)
      expect(geometryDisposed).toHaveBeenCalledOnce()
    } finally {
      booth.dispose()
      canopy.dispose()
    }
  })
})
