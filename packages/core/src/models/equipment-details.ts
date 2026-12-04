import type { Vector3Tuple } from 'three'
import type { BoxBatches } from '../geometry.js'

/** Add a recessed-looking grille to a +Z face using the vent and trim finishes. */
export function addFrontLouvers(
  boxes: BoxBatches,
  [width, height]: [number, number],
  [x, y, face]: Vector3Tuple,
  slats: number,
  part: string,
) {
  const pitch = height / (slats + 1)
  boxes.add('vent', [width, height, 0.018], [x, y, face + 0.009], part + '/backing')
  for (let index = 0; index < slats; index++) {
    boxes.add(
      'trim',
      [width - 0.036, pitch * 0.35, 0.023],
      [x, y - height / 2 + (index + 1) * pitch, face + 0.027],
      part + '/slat/' + index,
      [0.28, 0, 0],
    )
  }
}
