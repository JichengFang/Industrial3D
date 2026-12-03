import {
  Box3,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Raycaster,
  Vector3,
} from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  buildModel,
  createFactory,
  createModelRegistry,
  createSolarArray,
  createSolarPanel,
  defineParameters,
  getSolarArrayFootprint,
  ModelConfigError,
  mountSolarArray,
  parseModelConfig,
  resolveParameters,
} from '../src/index.js'

function glassOf(model: ReturnType<typeof createSolarArray> | ReturnType<typeof createSolarPanel>) {
  const glass = model.object3D.getObjectByName('glass')
  if (!(glass instanceof InstancedMesh) || !(glass.material instanceof MeshStandardMaterial)) {
    throw new Error('Missing photovoltaic glass batch')
  }
  return glass
}

describe('factory', () => {
  it('resolves a default loading door for short buildings and validates explicit conflicts', () => {
    const small = createFactory({ length: 8, width: 6, height: 3.5 })
    expect(small.config.parameters.doorHeight).toBeCloseTo(3.1)
    expect(() => createFactory({ height: 3.5, doorHeight: 4 })).toThrow('doorHeight:')
    expect(() => createFactory({ length: 8, doorWidth: 7 })).toThrow('doorWidth:')
    expect(() => createFactory({ roofSlope: 0 })).toThrow('roofSlope:')
    small.dispose()
  })

  it('accepts exact loading door clearances and preserves the rounded default height', () => {
    const exact = createFactory({ length: 8.1, height: 4.1, doorWidth: 6.45, doorHeight: 3.7 })
    const automatic = createFactory({ height: 4.1 })
    try {
      expect(exact.config.parameters.doorWidth).toBe(6.45)
      expect(exact.config.parameters.doorHeight).toBe(3.7)
      expect(automatic.config.parameters.doorHeight).toBe(3.7)
      expect(() => createFactory({ length: 8.1, doorWidth: 6.46 })).toThrow('doorWidth:')
      expect(() => createFactory({ height: 4.1, doorHeight: 3.71 })).toThrow('doorHeight:')
    } finally {
      exact.dispose()
      automatic.dispose()
    }
  })

  it('uses meters, a centered ground plane, and a gable ridge along X', () => {
    const model = createFactory({ length: 50, width: 24, height: 7, roofSlope: 20 }, 'gable')
    const rise = 12 * Math.tan((20 * Math.PI) / 180)
    expect(model.anchors.ridge.y).toBeCloseTo(7 + rise + 0.22)
    expect(model.bounds.max.y).toBeGreaterThan(model.anchors.ridge.y)
    expect(model.bounds.min.y).toBeCloseTo(0)
    expect(model.anchors.frontDoor.toArray()).toEqual([0, 0, 12])
    expect(model.roofDeck).toBeNull()
    const structure = model.object3D.getObjectByName('glass') as InstancedMesh
    expect(structure.count).toBeGreaterThan(1)
    expect(structure.userData.partIds).toContain('front/window/1')
    model.dispose()
  })

  it('uses a clear flat roof deck to mount an array in local coordinates', () => {
    const model = createFactory({ roofType: 'flat', roofSlope: 31 })
    const array = createSolarArray({ rows: 2, columns: 5 }, 'roof-array')
    expect(model.config.parameters.roofSlope).toBe(0)
    expect(() => mountSolarArray(model, array, { x: 100 })).toThrow('exceeds')
    mountSolarArray(model, array, { x: 2, z: -1 })
    expect(array.object3D.parent).toBe(model.object3D)
    expect(array.object3D.position.toArray()).toEqual([2, model.roofDeck?.height, -1])
    model.object3D.position.set(4, 3, -2)
    model.object3D.rotation.y = Math.PI / 2
    const roofWorld = model.object3D.localToWorld(model.anchors.roofDeck.clone())
    expect(roofWorld.toArray()).toEqual([4, 3 + Number(model.roofDeck?.height), -2])
    expect(new Box3().setFromObject(model.object3D).max.y).toBeGreaterThan(roofWorld.y)
    array.dispose()
    model.dispose()
    const gable = createFactory()
    const loose = createSolarArray({ rows: 1, columns: 1 })
    expect(() => mountSolarArray(gable, loose)).toThrow('flat rectangular deck')
    loose.dispose()
    gable.dispose()
  })
})

describe('solar', () => {
  it('rotates the 2D footprint with orientation and places an unmounted panel on Y = 0', () => {
    const portrait = createSolarPanel({ stand: false, tilt: 0 })
    const landscape = createSolarPanel({ stand: false, tilt: 0, orientation: 'landscape' })
    const inclined = createSolarPanel({ stand: false, tilt: 70 })
    const p = portrait.bounds.getSize(new Vector3())
    const l = landscape.bounds.getSize(new Vector3())
    expect(p.x).toBeCloseTo(1.134)
    expect(p.z).toBeCloseTo(2.278)
    expect(p.x).toBeCloseTo(l.z)
    expect(p.y).toBeCloseTo(0.035)
    expect(inclined.bounds.min.y).toBeCloseTo(0)
    expect(() => createSolarPanel({ length: 0.5, width: 1.5 })).toThrow('length:')
    for (const model of [portrait, landscape, inclined]) model.dispose()
  })

  it('matches footprint and generates stable row-major IDs and picking metadata', () => {
    const conf = { rows: 3, columns: 4, rowGap: 0.5, columnGap: 0.08, tilt: 12 }
    const array = createSolarArray(conf, 'array')
    const second = createSolarArray(conf, 'array')
    const size = array.bounds.getSize(new Vector3())
    const footprint = getSolarArrayFootprint(conf)
    expect(size.x).toBeCloseTo(footprint.length)
    expect(size.z).toBeCloseTo(footprint.width)
    expect(array.panelCount).toBe(12)
    expect(array.getPanel('r2c3')?.index).toBe(11)
    expect(array.getPanel(5)?.id).toBe('r1c1')
    expect(array.getPanel('r1c4')).toBeUndefined()
    expect(array.getPanel(0)?.center.z).toBeCloseTo(
      -(2.278 * Math.cos((12 * Math.PI) / 180) + 0.035 * Math.sin((12 * Math.PI) / 180) + 0.5),
    )
    expect(array.getPanel(5)).toEqual(second.getPanel(5))
    expect(glassOf(array).instanceMatrix.array).toEqual(glassOf(second).instanceMatrix.array)
    const center = array.getPanel(5)!.center
    const ray = new Raycaster(new Vector3(center.x, 10, center.z), new Vector3(0, -1, 0))
    const hit = ray.intersectObject(array.object3D, true)[0]
    expect(array.panelFromIntersection(hit)?.id).toBe('r1c1')
    expect(second.panelFromIntersection(hit)).toBeUndefined()
    array.dispose()
    second.dispose()
  })

  it('keeps support feet clear when steep, narrow modules require extra row pitch', () => {
    const options = {
      rows: 2,
      columns: 1,
      rowGap: 0,
      orientation: 'landscape',
      tilt: 70,
      length: 0.5,
      width: 0.35,
      thickness: 0.018,
    } as const
    const array = createSolarArray(options)
    try {
      const feet = array.object3D.getObjectByName('foot')
      if (!(feet instanceof InstancedMesh)) throw new Error('Missing support feet')
      feet.geometry.computeBoundingBox()
      const geometryBounds = feet.geometry.boundingBox!
      const rows = [new Box3(), new Box3()]
      const mountedFeet: Box3[] = []
      const matrix = new Matrix4()
      for (let index = 0; index < feet.count; index++) {
        feet.getMatrixAt(index, matrix)
        const row = feet.userData.partIds[index] === 'r0c0' ? rows[0] : rows[1]
        const foot = geometryBounds.clone().applyMatrix4(matrix)
        mountedFeet.push(foot)
        row.union(foot)
      }
      expect(mountedFeet[2].min.z).toBeGreaterThanOrEqual(mountedFeet[0].max.z - 1e-7)
      expect(rows[1].min.z).toBeGreaterThanOrEqual(rows[0].max.z - 1e-7)
      expect(getSolarArrayFootprint(options).width).toBeCloseTo(
        array.bounds.getSize(new Vector3()).z,
        6,
      )
    } finally {
      array.dispose()
    }
  })

  it('paints single and batched panels, atomically validates IDs and restores defaults', () => {
    const array = createSolarArray({ rows: 2, columns: 3 })
    const glass = glassOf(array)
    const sample = (index: number) => {
      const color = new Color()
      glass.getColorAt(index, color)
      return color.getHexString()
    }
    const original = sample(0)
    array.setPanelColor('r0c0', '#ffc088')
    expect(sample(0)).toBe('ffc088')
    expect(sample(1)).toBe(original)
    array.setPanelColors([
      [1, '#aabbcc'],
      ['r1c2', '#998877'],
    ])
    expect(sample(1)).toBe('aabbcc')
    expect(sample(5)).toBe('998877')
    expect(() =>
      array.setPanelColors([
        [0, '#111111'],
        [10, '#cccccc'],
      ]),
    ).toThrow(ModelConfigError)
    expect(sample(0)).toBe('ffc088')
    array.resetPanelColors('r0c0')
    expect(sample(0)).toBe(original)
    expect(sample(1)).toBe('aabbcc')
    array.resetPanelColors()
    expect(sample(5)).toBe(original)
    array.dispose()
    expect(() => array.setPanelColor(0, '#ffffff')).toThrow('disposed')
  })
})

describe('model conventions and lifecycle', () => {
  it('round-trips versioned JSON and rejects unsupported or invalid configurations', () => {
    const registry = createModelRegistry()
    const original = createFactory({ roofType: 'flat', wallColor: '#ABCDEF' }, 'warehouse')
    const loaded = registry.create(JSON.stringify(original.config))
    expect(loaded.config).toEqual(original.config)
    expect(loaded.bounds).toEqual(original.bounds)
    expect(loaded.config.parameters.wallColor).toBe('#abcdef')
    expect(() => parseModelConfig('no')).toThrow('Invalid JSON')
    expect(() => parseModelConfig({ ...original.config, version: 2 })).toThrow('version:')
    expect(() => registry.create({ ...original.config, type: 'unknown' })).toThrow('Unregistered')
    expect(() => registry.create({ ...original.config, parameters: { unknown: 1 } })).toThrow(
      'Unknown parameter',
    )
    expect(() => createSolarArray({ rows: 1.5 })).toThrow('integer')
    expect(() => createSolarPanel({ tilt: Number.NaN })).toThrow('tilt')
    original.dispose()
    loaded.dispose()
  })

  it('registers custom generators and cleans up failed generation', () => {
    const schema = defineParameters({
      active: {
        kind: 'boolean',
        label: 'Active',
        description: 'State.',
        group: 'Model',
        default: true,
      },
    })
    const generator = {
      type: 'custom',
      parameters: schema,
      create(input?: unknown, id?: string) {
        const p = resolveParameters(schema, input)
        return buildModel('custom', id, p, () => ({ top: new Vector3(0, 1, 0) }))
      },
    }
    const registry = createModelRegistry().register(generator)
    const model = registry.create({ version: 1, type: 'custom', id: 'example', parameters: {} })
    expect(model.anchors.top.y).toBe(1)
    expect(model.config.parameters.active).toBe(true)
    expect(() => registry.register(generator)).toThrow('duplicate')
    const dispose = vi.fn()
    expect(() =>
      buildModel('failed', undefined, {}, (_root, resource) => {
        resource.own({ dispose })
        throw new Error('incomplete')
      }),
    ).toThrow('incomplete')
    expect(dispose).toHaveBeenCalledOnce()
    model.dispose()
  })

  it('disposes model-owned objects once and leases shared geometry and textures', () => {
    const a = createSolarPanel()
    const b = createSolarPanel()
    const first = glassOf(a)
    const second = glassOf(b)
    const material = first.material as MeshStandardMaterial
    const map = material.map
    expect(map).not.toBeNull()
    expect(map).toBe((second.material as MeshStandardMaterial).map)
    expect(first.geometry).toBe(second.geometry)
    const onMapDispose = vi.fn()
    const onGeometryDispose = vi.fn()
    const onMaterialDispose = vi.fn()
    const onInstancesDispose = vi.fn()
    map!.addEventListener('dispose', onMapDispose)
    first.geometry.addEventListener('dispose', onGeometryDispose)
    material.addEventListener('dispose', onMaterialDispose)
    first.addEventListener('dispose', onInstancesDispose)
    const parent = new Group()
    parent.add(a.object3D, b.object3D)
    a.dispose()
    a.dispose()
    expect(parent.children).toEqual([b.object3D])
    expect(onMapDispose).not.toHaveBeenCalled()
    expect(onGeometryDispose).not.toHaveBeenCalled()
    expect(onMaterialDispose).toHaveBeenCalledOnce()
    expect(onInstancesDispose).toHaveBeenCalledOnce()
    b.dispose()
    expect(onMapDispose).toHaveBeenCalledOnce()
    expect(onGeometryDispose).toHaveBeenCalledOnce()
  })
})
