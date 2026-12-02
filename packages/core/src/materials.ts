import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  type ColorRepresentation,
} from 'three'
import type { ModelResources } from './resources.js'

/** Parameterized finish definitions. Callers own materials they create with this helper. */
export const industrialFinishes = {
  cladding: { color: '#c6c9c6', metalness: 0.24, roughness: 0.65 },
  roof: { color: '#707e85', metalness: 0.35, roughness: 0.64 },
  concrete: { color: '#a9a6a0', metalness: 0, roughness: 0.91 },
  glazing: { color: '#4f6975', metalness: 0.22, roughness: 0.22 },
  aluminum: { color: '#bcc5c9', metalness: 0.52, roughness: 0.37 },
  asphalt: { color: '#53585b', metalness: 0, roughness: 0.94 },
  polymer: { color: '#242c32', metalness: 0, roughness: 0.85 },
  paintedMetal: { color: '#596671', metalness: 0.21, roughness: 0.64 },
  fiberCement: { color: '#b9ae99', metalness: 0, roughness: 0.84 },
  galvanizedSteel: { color: '#899592', metalness: 0.48, roughness: 0.57 },
  roadMarking: { color: '#ded9c7', metalness: 0, roughness: 0.87 },
  bark: { color: '#777064', metalness: 0, roughness: 0.97 },
  foliage: { color: '#72806b', metalness: 0, roughness: 0.92 },
} as const

export type IndustrialFinish = keyof typeof industrialFinishes

export function createIndustrialMaterial(finish: IndustrialFinish, color?: ColorRepresentation) {
  const values = industrialFinishes[finish]
  return new MeshStandardMaterial({ ...values, color: color ?? values.color })
}

// The texture is laid out for the top (+Y) face of Three.js BoxGeometry. Mipmaps
// keep the fingers and cell gaps stable as arrays recede into the distance.
function photovoltaicCells(columns: number, rows: number): DataTexture {
  const width = 256
  const height = 512
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = ((x + 0.5) * columns) / width
      const v = ((y + 0.5) * rows) / height
      const cu = u % 1
      const cv = v % 1
      const noise = ((x * 13 + y * 17 + (x ^ y) * 7) % 11) - 5
      const gap = cu < 0.035 || cu > 0.965 || cv < 0.026 || cv > 0.974
      const chamfer = Math.min(cu, 1 - cu) + Math.min(cv, 1 - cv) < 0.1
      const busbar = Math.abs(((cu * 3) % 1) - 0.5) < 0.018
      const finger = (cv * 9) % 1 < 0.21
      const shift = ((Math.floor(u) * 37 + Math.floor(v) * 17) % 13) - 6
      const offset = (y * width + x) * 4
      const tone = gap || chamfer ? 100 : busbar ? 238 : finger ? 194 : 159 + shift
      data[offset] = tone + noise
      data[offset + 1] = tone + noise
      data[offset + 2] = tone + noise
      data[offset + 3] = 255
    }
  }
  const map = new DataTexture(data, width, height, RGBAFormat)
  map.colorSpace = SRGBColorSpace
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

export function createPhotovoltaicGlass(resources: ModelResources, columns: number, rows: number) {
  const map = resources.texture('photovoltaic:' + columns + ':' + rows, () =>
    photovoltaicCells(columns, rows),
  )
  return resources.own(
    new MeshPhysicalMaterial({
      map,
      color: '#ffffff',
      metalness: 0.19,
      roughness: 0.34,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.65,
    }),
  )
}

/** Lease a seamless aggregate map; road geometry sets the repeat in meters with its UVs. */
export function createAsphaltMaterial(resources: ModelResources, color?: ColorRepresentation) {
  const map = resources.texture('asphalt:aggregate', () => {
    const size = 128
    const pixels = new Uint8Array(size * size * 4)
    let state = 1297
    for (let offset = 0; offset < pixels.length; offset += 4) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      const grain = state >>> 24
      const tone = grain < 15 ? 125 + grain * 3 : grain > 237 ? 245 : 182 + (grain % 34)
      pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = tone
      pixels[offset + 3] = 255
    }
    const texture = new DataTexture(pixels, size, size, RGBAFormat)
    texture.colorSpace = SRGBColorSpace
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.needsUpdate = true
    return texture
  })
  const material = resources.own(createIndustrialMaterial('asphalt', color))
  material.map = map
  return material
}
