/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** floodFill.ts
 */

import type { RgbColor } from '../../colors/colorConversion'
import { findSimilarPixels } from '../selection/findSimilarPixels'
import { isPixelSelected } from '../selection/selectionBounds'
import type { Selection } from '../selection/types'

export {
  MAX_COLOR_TOLERANCE as MAX_FILL_TOLERANCE,
  MIN_COLOR_TOLERANCE as MIN_FILL_TOLERANCE,
} from '../selection/findSimilarPixels'

interface FloodFillOptions {
  x: number
  y: number
  color: RgbColor
  tolerance: number
  selection: Selection | null
}

// Fills the 4-connected region of pixels similar to the seed pixel (max difference
// over premultiplied RGBA channels <= tolerance), restricted to the active selection
// (rectangle, lasso or magic wand). Returns null when the seed is outside of it.
export function floodFill(imageData: ImageData, options: FloodFillOptions): ImageData | null {
  const region = findSimilarPixels(imageData, {
    x: options.x,
    y: options.y,
    tolerance: options.tolerance,
    contiguous: true,
    isAllowed: (x, y) => isPixelSelected(options.selection, x, y),
  })

  if (!region) {
    return null
  }

  const result = new Uint8ClampedArray(imageData.data)

  region.forEach((isFilled, pixel) => {
    if (!isFilled) {
      return
    }

    const index = pixel * 4

    result[index] = options.color.red
    result[index + 1] = options.color.green
    result[index + 2] = options.color.blue
    result[index + 3] = 255
  })

  return new ImageData(result, imageData.width, imageData.height)
}
