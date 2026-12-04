import { Group, InstancedMesh, Mesh, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  createBatteryContainer,
  createCompactSubstation,
  createDcCharger,
  createModelRegistry,
  createSolarCombiner,
  createStorageConverter,
} from '../src/index.js'

const equipment = [
  {
    type: 'solar-combiner',
    create: () => createSolarCombiner({ width: 0.4, height: 0.48, depth: 0.18, stringInputs: 12 }),
    invalid: { stringInputs: 2.5 },
    part: 'glands/input/11',
    anchor: 'mounting',
  },
  {
    type: 'compact-substation',
    create: () => createCompactSubstation({ length: 3.8, depth: 1.85, height: 2.15 }),
    invalid: { depth: 1 },
    part: 'transformer/right/exhaust/slat/4',
    anchor: 'service',
  },
  {
    type: 'battery-container',
    create: () => createBatteryContainer({ length: 4.5, depth: 2, height: 2.4, rackDoors: 6 }),
    invalid: { rackDoors: 7 },
    part: 'rack/5/latch',
    anchor: 'cooling',
  },
  {
    type: 'storage-converter',
    create: () => createStorageConverter({ bays: 4, bayWidth: 0.55, height: 1.8, depth: 0.72 }),
    invalid: { bays: 1 },
    part: 'bay/3/intake/slat/6',
    anchor: 'service',
  },
  {
    type: 'dc-charger',
    create: () => createDcCharger({ width: 0.45, height: 1.55, depth: 0.3, connectors: 'dual' }),
    invalid: { connectors: 'triple' },
    part: 'connector/left/cable',
    anchor: 'interface',
  },
]

describe('energy equipment', () => {
  it.each(equipment)(
    '$type validates options, restores JSON and keeps its parts addressable',
    (entry) => {
      const model = entry.create()
      const registry = createModelRegistry()
      const restored = registry.create(JSON.stringify(model.config))
      try {
        expect(model.config.type).toBe(entry.type)
        expect(model.bounds.isEmpty()).toBe(false)
        expect(model.bounds.getSize(new Vector3()).toArray().every(Number.isFinite)).toBe(true)
        if (entry.type === 'solar-combiner') {
          expect(model.bounds.min.z).toBeCloseTo(0)
          expect(model.anchors.mounting.toArray()).toEqual([0, 0, 0])
        } else {
          expect(model.bounds.min.y).toBeCloseTo(0)
          expect(
            model.bounds.clone().expandByScalar(1e-6).containsPoint(model.anchors[entry.anchor]),
          ).toBe(true)
        }
        expect(restored.config).toEqual(model.config)
        expect(restored.bounds.equals(model.bounds)).toBe(true)
        const parts: string[] = []
        restored.object3D.traverse((child) => {
          if (child instanceof InstancedMesh) parts.push(...(child.userData.partIds as string[]))
          else if (child instanceof Mesh) parts.push(child.userData.partId as string)
        })
        expect(parts).toContain(entry.part)
        expect(parts.every(Boolean)).toBe(true)
        expect(new Set(parts).size).toBe(parts.length)
        expect(() => registry.create({ ...model.config, parameters: entry.invalid })).toThrow(
          Object.keys(entry.invalid)[0],
        )
      } finally {
        restored.dispose()
        model.dispose()
      }
    },
  )

  it.each(equipment)('$type disposes owned meshes while shared geometry stays leased', (entry) => {
    const first = entry.create()
    const second = entry.create()
    const host = new Group()
    host.add(first.object3D, second.object3D)
    try {
      const firstMesh = first.object3D.children.find((mesh) => mesh instanceof InstancedMesh)
      const secondMesh = second.object3D.children.find((mesh) => mesh instanceof InstancedMesh)
      if (!firstMesh || !secondMesh) throw new Error('Missing model batches')
      expect(firstMesh.geometry).toBe(secondMesh.geometry)
      const releaseMesh = vi.fn()
      const releaseBox = vi.fn()
      firstMesh.addEventListener('dispose', releaseMesh)
      firstMesh.geometry.addEventListener('dispose', releaseBox)
      first.dispose()
      first.dispose()
      expect(host.children).toEqual([second.object3D])
      expect(releaseMesh).toHaveBeenCalledTimes(1)
      expect(releaseBox).not.toHaveBeenCalled()
      second.dispose()
      expect(releaseBox).toHaveBeenCalledTimes(1)
      expect(host.children).toHaveLength(0)
    } finally {
      first.dispose()
      second.dispose()
    }
  })

  it('keeps a single charger holster on +X and releases its swept cable geometry', () => {
    const charger = createDcCharger({ connectors: 'single' })
    try {
      expect(charger.object3D.getObjectByName('connector/left/cable')).toBeUndefined()
      const cable = charger.object3D.getObjectByName('connector/right/cable')
      if (!(cable instanceof Mesh)) throw new Error('Missing charging cable')
      const releaseCable = vi.fn()
      cable.geometry.addEventListener('dispose', releaseCable)
      charger.dispose()
      expect(releaseCable).toHaveBeenCalledTimes(1)
    } finally {
      charger.dispose()
    }
  })
})
