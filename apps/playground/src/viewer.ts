import {
  ACESFilmicToneMapping,
  Box3,
  Color,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Intersection,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Model } from '@industrial3d/core'

export const presets = {
  light: {
    label: 'Light Industrial',
    background: '#d3dbd9',
    ground: '#acb9b5',
    grid: '#899c98',
    sun: 2.57,
    ambient: 1.24,
    exposure: 1.06,
    shadows: true,
  },
  dark: {
    label: 'Dark Industrial',
    background: '#263139',
    ground: '#37444a',
    grid: '#768a94',
    sun: 2.45,
    ambient: 1.12,
    exposure: 1.05,
    shadows: true,
  },
  natural: {
    label: 'Natural Industrial',
    background: '#d6dcd0',
    ground: '#adb69f',
    grid: '#7c8c79',
    sun: 2.48,
    ambient: 1.52,
    exposure: 1.06,
    shadows: true,
  },
} as const

function isSite(type: string) {
  return type === 'industrial-park' || type === 'logistics-campus'
}

const fitByBounds = new Set([
  'office',
  'warehouse',
  'guardhouse',
  'parking-canopy',
  'solar-inverter',
  'solar-combiner',
  'compact-substation',
  'battery-container',
  'storage-converter',
  'dc-charger',
  'energy-station',
  'road',
  'fence',
  'tree',
  'service-yard',
  'scene-json',
])

// Fit every corner in camera space instead of estimating from the longest axis.
// This keeps tall trees and narrow fence runs visible across viewport sizes.
function boundsDistance(
  bounds: Box3,
  center: Vector3,
  direction: Vector3,
  camera: PerspectiveCamera,
) {
  const toCamera = new Matrix4().lookAt(direction, new Vector3(), camera.up).transpose()
  const vertical = Math.tan((camera.fov * Math.PI) / 360) * 0.78
  const horizontal = vertical * camera.aspect
  const point = new Vector3()
  let distance = 0
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        point.set(x, y, z).sub(center).applyMatrix4(toCamera)
        distance = Math.max(
          distance,
          point.z + Math.max(Math.abs(point.x) / horizontal, Math.abs(point.y) / vertical),
        )
      }
    }
  }
  return distance
}

export type Preset = keyof typeof presets
export type Appearance = {
  background: string
  ground: string
  grid: string
  sun: number
  ambient: number
  exposure: number
  shadows: boolean
}
export type View = 'perspective' | 'front' | 'top' | 'detail' | 'overview'
export type Mode = 'orbit' | 'translate' | 'rotate' | 'scale'
export interface RenderStats {
  calls: number
  triangles: number
  geometries: number
  textures: number
  milliseconds: number
}

export function createViewer(
  host: HTMLElement,
  onRender: (stats: RenderStats) => void,
  onPick: (hits: Intersection[]) => void,
  fixed = false,
) {
  const scene = new Scene()
  const background = new Color()
  scene.background = background
  const camera = new PerspectiveCamera(37, 1, 0.01, 2500)
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(fixed ? 1 : Math.min(window.devicePixelRatio, 1.65))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = PCFShadowMap
  host.append(renderer.domElement)

  const room = new RoomEnvironment()
  const pmrem = new PMREMGenerator(renderer)
  const environment = pmrem.fromScene(room, 0.05)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.57
  room.dispose()
  pmrem.dispose()

  const sun = new DirectionalLight('#fff3df', 2.22)
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00012
  sun.shadow.radius = 3.2
  const sky = new HemisphereLight('#f3f9ff', '#a6a394', 1.65)
  scene.add(sun, sun.target, sky)

  const ground = new Mesh(new PlaneGeometry(1, 1), new MeshStandardMaterial({ roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const grid = new GridHelper(1, 87, 0xffffff, 0xffffff)
  grid.material.transparent = true
  grid.material.opacity = 0.12
  grid.material.depthWrite = false
  scene.add(grid)

  const pivot = new Group()
  scene.add(pivot)
  const orbit = new OrbitControls(camera, renderer.domElement)
  orbit.enableDamping = false
  orbit.maxPolarAngle = Math.PI * 0.505
  orbit.zoomToCursor = true

  const transform = new TransformControls(camera, renderer.domElement)
  transform.setSize(0.82)
  const gizmo = transform.getHelper()
  scene.add(gizmo)
  const raycaster = new Raycaster()
  const pointer = new Vector2()
  let model: Model | undefined
  let frame = 0
  let disposed = false
  let mode: Mode = 'orbit'
  let view: View = 'perspective'
  let lastSize = new Vector3(1, 1, 1)
  let down: { x: number; y: number } | undefined

  function render(report = true) {
    const start = performance.now()
    renderer.render(scene, camera)
    const { render: result, memory } = renderer.info
    const stats = {
      calls: result.calls,
      triangles: result.triangles,
      geometries: memory.geometries,
      textures: memory.textures,
      milliseconds: performance.now() - start,
    }
    if (report) onRender(stats)
    return stats
  }

  function invalidate() {
    if (disposed || frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      render()
    })
  }

  function invalidateShadows() {
    renderer.shadowMap.needsUpdate = true
    invalidate()
  }

  const onDragChange = (event: { value: unknown }) => {
    orbit.enabled = !event.value
  }
  orbit.addEventListener('change', invalidate)
  transform.addEventListener('change', invalidate)
  transform.addEventListener('objectChange', invalidateShadows)
  transform.addEventListener('dragging-changed', onDragChange)
  const element = renderer.domElement
  const onPointerDown = (event: PointerEvent) => {
    down = event.button === 0 ? { x: event.clientX, y: event.clientY } : undefined
  }
  const onPointerUp = (event: PointerEvent) => {
    const start = down
    down = undefined
    if (
      mode !== 'orbit' ||
      !model ||
      !start ||
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4
    )
      return
    const rect = element.getBoundingClientRect()
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    )
    raycaster.setFromCamera(pointer, camera)
    onPick(raycaster.intersectObject(model.object3D, true))
  }
  element.addEventListener('pointerdown', onPointerDown)
  element.addEventListener('pointerup', onPointerUp)

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    if (model) setView(view)
    invalidate()
  })
  resize.observe(host)

  function setView(next: View) {
    view = next
    if (!model) return
    const bounds = new Box3().setFromObject(pivot)
    const center = bounds.getCenter(new Vector3())
    const size = bounds.getSize(new Vector3())
    const length = Math.max(size.x, size.y, size.z, 0.18)
    const useBoundsFit = fitByBounds.has(model.config.type)
    const direction =
      next === 'top'
        ? new Vector3(0, 1, 0.001)
        : next === 'front'
          ? new Vector3(0, 0.08, 1)
          : model.config.type === 'solar-panel'
            ? new Vector3(1, 1.52, 1.24)
            : new Vector3(
                1.45,
                isSite(model.config.type) ||
                  ['scene-json', 'energy-station'].includes(model.config.type)
                  ? 1.48
                  : model.config.type === 'solar-array'
                    ? 1.45
                    : 0.87,
                1.52,
              )

    let detailDistance = length * 0.29
    if (next === 'detail') {
      const p = model.config.parameters
      switch (model.config.type) {
        case 'factory':
          center.set(Number(p.length) * 0.08, Number(p.height) * 0.43, Number(p.width) * 0.5)
          direction.set(0.55, 0.26, 1)
          break
        case 'office':
          center.set(0, Number(p.floorHeight) * 0.68, Number(p.width) / 2)
          direction.set(0.38, 0.19, 1)
          detailDistance = length * 0.43
          break
        case 'warehouse':
          center.set(0, Number(p.height) * 0.29, Number(p.width) / 2)
          direction.set(0.48, 0.12, 1)
          break
        case 'road':
          center.x = Number(p.length) / 2 - 4.5
          direction.set(0.66, 0.88, 1)
          break
        case 'fence':
          direction.set(0.44, 0.19, 1)
          break
        case 'solar-inverter':
          center.y -= size.y * 0.06
          direction.set(0.58, 0.09, -1)
          detailDistance = length * 1.88
          break
        case 'solar-combiner':
          center.y -= size.y * 0.06
          direction.set(0.6, 0.1, 1)
          detailDistance = length * 2.02
          break
        case 'compact-substation':
        case 'storage-converter':
        case 'dc-charger':
          direction.set(0.42, 0.23, 1)
          detailDistance = boundsDistance(bounds, center, direction.normalize(), camera) * 0.83
          break
        case 'battery-container':
          direction.set(1.25, 0.37, 1)
          detailDistance = boundsDistance(bounds, center, direction.normalize(), camera) * 0.83
          break
        default:
          if (!useBoundsFit) center.y -= size.y * 0.14
      }
    } else if (!useBoundsFit) {
      center.y -= size.y * 0.14
    }
    direction.normalize()
    const screenFov = Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect)
    const fit =
      camera.aspect < 1
        ? 0.64
        : model.config.type === 'solar-array' || model.config.type === 'solar-panel'
          ? 0.6
          : 0.57
    let distance = (length * fit) / screenFov
    if (next === 'detail') distance = detailDistance / Math.min(1, camera.aspect)
    else if (useBoundsFit) distance = boundsDistance(bounds, center, direction, camera)
    if (next === 'overview') distance *= 1.6
    orbit.target.copy(center)
    camera.position.copy(center).addScaledVector(direction, distance)
    const { clientWidth, clientHeight } = host
    if (clientWidth && clientHeight) {
      const framing =
        next === 'perspective' && !useBoundsFit ? (camera.aspect < 1 ? 0.023 : 0.064) : 0
      camera.setViewOffset(
        clientWidth,
        clientHeight,
        0,
        clientHeight * framing,
        clientWidth,
        clientHeight,
      )
    }
    camera.near = Math.max(0.005, length / 120)
    camera.far = length * 26
    camera.updateProjectionMatrix()
    orbit.minDistance = length * 0.055
    orbit.maxDistance = length * 12
    orbit.update()
    invalidate()
  }

  function setModel(next: Model, fit: boolean) {
    model?.dispose()
    model = next
    pivot.clear()
    pivot.add(next.object3D)
    const size = next.bounds.getSize(new Vector3())
    const span = Math.max(size.x, size.y, size.z, 0.5)
    const minY = Math.min(next.bounds.min.y, 0)
    const center = next.bounds.getCenter(new Vector3())
    ground.visible = grid.visible = !isSite(next.config.type)
    ground.position.y = minY - span * 0.002
    grid.position.y = ground.position.y + span * 0.0005
    ground.scale.setScalar(span * 32)
    grid.scale.setScalar(span * 6)
    sun.position.set(-span * 0.75, span * 1.25, span * 0.9)
    sun.target.position.copy(center)
    const shadow = sun.shadow.camera
    shadow.left = shadow.bottom = -span * 0.77
    shadow.right = shadow.top = span * 0.77
    shadow.near = 0.1
    shadow.far = span * 4
    shadow.updateProjectionMatrix()
    sun.shadow.normalBias = span * 0.00036
    if (fit) {
      pivot.position.set(0, 0, 0)
      pivot.rotation.set(0, 0, 0)
      pivot.scale.set(1, 1, 1)
    }
    if (fit || size.distanceTo(lastSize) > lastSize.length() * 0.42) setView(view)
    lastSize = size
    invalidateShadows()
  }

  function applyAppearance(appearance: Appearance) {
    background.set(appearance.background)
    ground.material.color.set(appearance.ground)
    grid.material.color.set(appearance.grid)
    sun.intensity = appearance.sun
    sky.intensity = appearance.ambient
    sun.castShadow = appearance.shadows
    renderer.toneMappingExposure = appearance.exposure
    invalidateShadows()
  }

  return {
    setAccessibleName(label: string) {
      element.setAttribute('aria-label', label)
    },
    setModel,
    setView,
    applyAppearance,
    setMode(next: Mode) {
      mode = next
      if (next === 'orbit') transform.detach()
      else {
        transform.setMode(next)
        transform.attach(pivot)
      }
      invalidate()
    },
    invalidate,
    async benchmark(count: number) {
      const gl = renderer.getContext()
      let latest = render(false)
      gl.finish()
      const first = performance.now()
      let previous = first
      const frameTimes = []
      for (let i = 0; i < count; i++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        orbit.rotateLeft(0.002)
        // Consume the frame requested by the orbit change before measuring.
        cancelAnimationFrame(frame)
        frame = 0
        latest = render(false)
        gl.finish()
        const now = performance.now()
        frameTimes.push(now - previous)
        previous = now
      }
      frameTimes.sort((a, b) => a - b)
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      const driver = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) as string
      return {
        ...latest,
        frames: count,
        fps: (1000 * count) / (previous - first),
        frameTimeMs: {
          mean: (previous - first) / count,
          p95: frameTimes[Math.ceil(count * 0.95) - 1],
          max: frameTimes[count - 1],
        },
        renderer: driver,
      }
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      resize.disconnect()
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointerup', onPointerUp)
      orbit.removeEventListener('change', invalidate)
      transform.removeEventListener('change', invalidate)
      transform.removeEventListener('objectChange', invalidateShadows)
      transform.removeEventListener('dragging-changed', onDragChange)
      orbit.dispose()
      transform.dispose()
      model?.dispose()
      sun.dispose()
      grid.dispose()
      ground.geometry.dispose()
      ground.material.dispose()
      environment.dispose()
      renderer.dispose()
      element.remove()
    },
  }
}
