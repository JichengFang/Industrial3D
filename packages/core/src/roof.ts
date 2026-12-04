import type { FactoryModel } from './models/factory.js'
import { type SolarArrayModel } from './models/solar.js'
import { ModelConfigError } from './parameters.js'
import type { Model } from './types.js'

type RoofMountOptions = { x?: number; z?: number; margin?: number }

/** Parent a regular array to a flat factory roof after validating both deck margins. */
export function mountSolarArray(
  factory: FactoryModel,
  array: SolarArrayModel,
  options: RoofMountOptions = {},
): void {
  const height = getSolarRoofHeight(factory, array, options)
  array.object3D.position.set(options.x ?? 0, height, options.z ?? 0)
  array.object3D.rotation.set(0, 0, 0)
  array.object3D.scale.set(1, 1, 1)
  factory.object3D.add(array.object3D)
}

export function getSolarRoofHeight(
  factory: Model,
  array: Model,
  { x = 0, z = 0, margin = 0.35 }: RoofMountOptions,
  path?: string,
): number {
  const deck = 'roofDeck' in factory ? factory.roofDeck : undefined
  if (
    typeof deck !== 'object' ||
    deck === null ||
    !('length' in deck && 'width' in deck && 'height' in deck) ||
    typeof deck.length !== 'number' ||
    typeof deck.width !== 'number' ||
    typeof deck.height !== 'number' ||
    ![deck.length, deck.width, deck.height].every(Number.isFinite) ||
    deck.length <= 0 ||
    deck.width <= 0
  )
    throw new ModelConfigError(path ?? 'roofType', 'Roof mounting requires a flat rectangular deck')
  if (![x, z, margin].every(Number.isFinite) || margin < 0) {
    throw new ModelConfigError(
      path ?? 'mount',
      'Offsets and margin must be finite and margin must be nonnegative',
    )
  }
  const { min, max } = array.bounds
  if (array.bounds.isEmpty() || ![...min, ...max].every(Number.isFinite))
    throw new ModelConfigError(path ?? 'mount', 'The array must have finite, nonempty bounds')
  if (
    x + min.x - margin < -deck.length / 2 ||
    x + max.x + margin > deck.length / 2 ||
    z + min.z - margin < -deck.width / 2 ||
    z + max.z + margin > deck.width / 2
  ) {
    throw new ModelConfigError(path ?? 'mount', 'The array exceeds the clear rectangular roof deck')
  }
  return deck.height
}
