/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** selectionBounds.ts
 */

import type { RectangleSelection, Selection } from './types'

export interface PixelBounds {
  startX: number
  startY: number
  endX: number
  endY: number
}

export function hasArea<T extends RectangleSelection>(selection: T | null): selection is T {
  return selection !== null && selection.width > 0 && selection.height > 0
}

// Integer pixel bounds (end exclusive) of the editable area: the active selection
// clamped to the image, or the whole image when nothing is selected.
export function getEditableBounds(
  selection: RectangleSelection | null,
  width: number,
  height: number,
): PixelBounds {
  if (!hasArea(selection)) {
    return { startX: 0, startY: 0, endX: width, endY: height }
  }

  return {
    startX: Math.max(0, Math.floor(selection.x)),
    startY: Math.max(0, Math.floor(selection.y)),
    endX: Math.min(width, Math.ceil(selection.x + selection.width)),
    endY: Math.min(height, Math.ceil(selection.y + selection.height)),
  }
}

export function isInsideBounds(bounds: PixelBounds, x: number, y: number): boolean {
  return x >= bounds.startX && x < bounds.endX && y >= bounds.startY && y < bounds.endY
}

// Whether pixel (x, y) can be edited: inside the selection rectangle and, for a
// lasso / magic wand selection, inside its mask. Everything is editable without one.
export function isPixelSelected(selection: Selection | null, x: number, y: number): boolean {
  if (!hasArea(selection)) {
    return true
  }

  const { mask } = selection

  if (!mask) {
    return (
      x >= Math.floor(selection.x) &&
      x < Math.ceil(selection.x + selection.width) &&
      y >= Math.floor(selection.y) &&
      y < Math.ceil(selection.y + selection.height)
    )
  }

  return (
    x >= 0 && x < mask.width && y >= 0 && y < mask.height && mask.data[y * mask.width + x] === 1
  )
}

// Copies back the original pixels outside a masked selection (rectangles are
// already enforced by clipping to the bounds). Mutates and returns `result`.
export function keepInsideSelection(
  original: ImageData,
  result: ImageData,
  selection: Selection | null,
): ImageData {
  if (!hasArea(selection) || !selection.mask) {
    return result
  }

  const { data } = selection.mask

  for (let pixel = 0; pixel < data.length; pixel += 1) {
    if (data[pixel] === 1) {
      continue
    }

    const index = pixel * 4

    result.data[index] = original.data[index]
    result.data[index + 1] = original.data[index + 1]
    result.data[index + 2] = original.data[index + 2]
    result.data[index + 3] = original.data[index + 3]
  }

  return result
}
