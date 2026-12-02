import type { FactoryModel } from './models/factory.js'
import { type SolarArrayModel } from './models/solar.js'
import { ModelConfigError } from './parameters.js'

/** Parent a regular array to a flat factory roof after validating both deck margins. */
export function mountSolarArray(
  factory: FactoryModel,
  array: SolarArrayModel,
  options: { x?: number; z?: number; margin?: number } = {},
): void {
  const deck = factory.roofDeck
  if (!deck)
    throw new ModelConfigError('roofType', 'Roof mounting requires a flat rectangular deck')
  const { x = 0, z = 0, margin = 0.35 } = options
  if (![x, z, margin].every(Number.isFinite) || margin < 0) {
    throw new ModelConfigError(
      'mount',
      'Offsets and margin must be finite and margin must be nonnegative',
    )
  }
  const { min, max } = array.bounds
  if (
    x + min.x - margin < -deck.length / 2 ||
    x + max.x + margin > deck.length / 2 ||
    z + min.z - margin < -deck.width / 2 ||
    z + max.z + margin > deck.width / 2
  ) {
    throw new ModelConfigError('mount', 'The array exceeds the clear rectangular roof deck')
  }
  array.object3D.position.set(x, deck.height, z)
  array.object3D.rotation.set(0, 0, 0)
  array.object3D.scale.set(1, 1, 1)
  factory.object3D.add(array.object3D)
}
