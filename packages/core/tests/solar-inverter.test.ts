import { Group, InstancedMesh, Mesh, Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import installation from '../../../examples/scenes/rooftop-pv-installation.json'
import { createModelRegistry, createScene, createSolarInverter } from '../src/index.js'

function connectors(object: Group) {
  const ports = object.getObjectByName('connectors')
  if (!(ports instanceof InstancedMesh)) throw new Error('Missing instanced inverter connectors')
  return ports
}

describe('solar string inverter', () => {
  it.each([
    { width: 0.55, height: 0.42, depth: 0.18, dcInputs: 8 },
    { width: 1.2, height: 0.9, depth: 0.38, dcInputs: 2 },
  ])('includes the bracket and connectors in bounds for $width m enclosures', (options) => {
    const inverter = createSolarInverter(options)
    try {
      expect(inverter.anchors.mounting.toArray()).toEqual([0, 0, 0])
      expect(inverter.bounds.min.z).toBeCloseTo(0, 6)
      expect(inverter.bounds.max.z).toBeCloseTo(0.072 + options.depth + 0.008, 6)
      expect(inverter.bounds.min.y).toBeCloseTo(-options.height / 2 - 0.0605, 6)
      expect(inverter.bounds.max.y).toBeCloseTo(options.height / 2, 6)
      expect(inverter.bounds.getSize(new Vector3()).x).toBeCloseTo(options.width, 6)
      const ports = connectors(inverter.object3D)
      expect(ports.count).toBe(options.dcInputs * 2 + 1)
      expect(ports.userData.partIds).toEqual([
        ...Array.from({ length: options.dcInputs }, (_, i) => [
          'connectors/dc/' + i + '/positive',
          'connectors/dc/' + i + '/negative',
        ]).flat(),
        'connectors/ac',
      ])
    } finally {
      inverter.dispose()
    }
  })

  it('restores a typed inverter from versioned JSON and rejects invalid device options', () => {
    const inverter = createSolarInverter({ coverColor: '#a9b7b1', dcInputs: 4 }, 'roof-inverter')
    const registry = createModelRegistry()
    const restored = registry.create(JSON.stringify(inverter.config))
    try {
      expect(restored.config).toEqual(inverter.config)
      expect(restored.bounds.equals(inverter.bounds)).toBe(true)
      const readWith = (parameters: Record<string, unknown>) =>
        registry.create(JSON.stringify({ ...inverter.config, parameters }))
      expect(() => readWith({ dcInputs: 2.5 })).toThrow('dcInputs')
      expect(() => readWith({ dcInputs: 9 })).toThrow('dcInputs')
      expect(() => readWith({ coverColor: 'blue' })).toThrow('coverColor')
      expect(() => readWith({ depth: 0.01 })).toThrow('depth')
    } finally {
      restored.dispose()
      inverter.dispose()
    }
  })

  it('loads the roof installation through the public registry and restores both mounts', () => {
    const registry = createModelRegistry()
    const scene = createScene(installation, registry)
    const restored = createScene(JSON.stringify(scene.captureConfig()), registry)
    try {
      for (const candidate of [scene, restored]) {
        const building = candidate.getModel('pv-building')
        const inverter = candidate.getModel('pv-inverter')
        const array = candidate.getModel('pv-roof-array')
        expect(building).toBeDefined()
        expect(inverter?.object3D.parent).toBe(building?.object3D)
        expect(inverter?.object3D.position.toArray()).toEqual([3.75, 1.5, 6.0315])
        expect(array?.object3D.parent).toBe(building?.object3D)
      }
      expect(restored.bounds.equals(scene.bounds)).toBe(true)
    } finally {
      restored.dispose()
      scene.dispose()
    }
  })

  it('disposes owned meshes and leases the shared box until the last inverter is disposed', () => {
    const first = createSolarInverter()
    const second = createSolarInverter()
    try {
      const host = new Group()
      host.add(first.object3D, second.object3D)
      const firstPorts = connectors(first.object3D)
      const firstRail = first.object3D.getObjectByName('steel')
      const secondRail = second.object3D.getObjectByName('steel')
      const cover = first.object3D.getObjectByName('enclosure/cover')
      if (
        !(firstRail instanceof Mesh) ||
        !(secondRail instanceof Mesh) ||
        !(cover instanceof Mesh)
      ) {
        throw new Error('Missing inverter assembly')
      }
      expect(firstRail.geometry).toBe(secondRail.geometry)
      const disposeBox = vi.fn()
      const disposePorts = vi.fn()
      const disposePortGeometry = vi.fn()
      const disposeCover = vi.fn()
      firstRail.geometry.addEventListener('dispose', disposeBox)
      firstPorts.addEventListener('dispose', disposePorts)
      firstPorts.geometry.addEventListener('dispose', disposePortGeometry)
      cover.geometry.addEventListener('dispose', disposeCover)
      first.dispose()
      first.dispose()
      expect(host.children).toEqual([second.object3D])
      expect(disposeBox).not.toHaveBeenCalled()
      expect(disposePorts).toHaveBeenCalledTimes(1)
      expect(disposePortGeometry).toHaveBeenCalledTimes(1)
      expect(disposeCover).toHaveBeenCalledTimes(1)
      second.dispose()
      expect(disposeBox).toHaveBeenCalledTimes(1)
      expect(host.children).toHaveLength(0)
    } finally {
      first.dispose()
      second.dispose()
    }
  })
})
