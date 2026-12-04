/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** magicWand.ts
 */

import { createMaskSelection } from './createMaskSelection'
import { findSimilarPixels } from './findSimilarPixels'
import type { MagicWandOptions, Selection } from './types'

// Selects the pixels similar to the clicked one, contiguous to it or anywhere in
// the image. Returns null when the click is outside the image.
export function selectByColor(
  imageData: ImageData,
  x: number,
  y: number,
  options: MagicWandOptions,
): Selection | null {
  const region = findSimilarPixels(imageData, {
    x,
    y,
    tolerance: options.tolerance,
    contiguous: options.mode === 'contiguous',
  })

  return region ? createMaskSelection(region, imageData.width, imageData.height) : null
}
