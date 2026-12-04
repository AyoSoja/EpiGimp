/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** createMaskSelection.ts
 */

import type { Selection, SelectionPoint } from './types'

// Builds a selection from a document-sized coverage array, with its bounding box.
// Returns null when no pixel is selected.
export function createMaskSelection(
  data: Uint8Array,
  width: number,
  height: number,
): Selection | null {
  let minX = width
  let minY = height
  let maxX = -1
  let maxY = -1

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[y * width + x] !== 1) {
        continue
      }

      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y)
    }
  }

  if (maxX === -1) {
    return null
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    mask: { width, height, data },
  }
}

// Rasterizes a closed polygon (lasso): a pixel is selected when its center is inside
// (even-odd rule). Returns null for fewer than 3 points or an empty area.
export function createPolygonSelection(
  points: SelectionPoint[],
  width: number,
  height: number,
): Selection | null {
  if (points.length < 3) {
    return null
  }

  const data = new Uint8Array(width * height)

  for (let y = 0; y < height; y += 1) {
    const centerY = y + 0.5
    const crossings: number[] = []

    points.forEach((start, index) => {
      const end = points[(index + 1) % points.length]

      // Half-open rule: a vertex on the scanline is counted once.
      if (start.y <= centerY === end.y <= centerY) {
        return
      }

      crossings.push(start.x + ((centerY - start.y) * (end.x - start.x)) / (end.y - start.y))
    })

    crossings.sort((first, second) => first - second)

    for (let pair = 0; pair + 1 < crossings.length; pair += 2) {
      // Pixels whose center x + 0.5 lies in [left, right).
      const firstX = Math.max(0, Math.ceil(crossings[pair] - 0.5))
      const lastX = Math.min(width, Math.ceil(crossings[pair + 1] - 0.5))

      data.fill(1, y * width + firstX, y * width + Math.max(firstX, lastX))
    }
  }

  return createMaskSelection(data, width, height)
}
