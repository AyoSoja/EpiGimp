/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** maskSelection.ts
 */

import { getEditableBounds, hasArea, isPixelSelected } from '../tools/selection/selectionBounds'
import type { Selection } from '../tools/selection/types'

// Hides (paints black on the mask) every selected pixel.
export function maskSelection(imageData: ImageData, selection: Selection): ImageData {
  const result = new ImageData(
    new Uint8ClampedArray(imageData.data),
    imageData.width,
    imageData.height,
  )

  if (!hasArea(selection)) {
    return result
  }

  const { startX, startY, endX, endY } = getEditableBounds(
    selection,
    imageData.width,
    imageData.height,
  )

  for (let y = startY; y < endY; y += 1) {
    for (let x = startX; x < endX; x += 1) {
      if (!isPixelSelected(selection, x, y)) {
        continue
      }

      const index = (y * imageData.width + x) * 4

      result.data[index] = 0
      result.data[index + 1] = 0
      result.data[index + 2] = 0
      result.data[index + 3] = 255
    }
  }

  return result
}
