/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** createMaskSelection.test.ts
 */

import { describe, expect, it } from 'vitest'

import { createMaskSelection, createPolygonSelection } from './createMaskSelection'
import type { Selection } from './types'

// One row string per image row: '#' selected, '.' not selected.
function maskMap(selection: Selection | null): string[] {
  const mask = selection?.mask

  if (!mask) {
    return []
  }

  return Array.from({ length: mask.height }, (_, y) =>
    Array.from(mask.data.slice(y * mask.width, (y + 1) * mask.width), (value) =>
      value === 1 ? '#' : '.',
    ).join(''),
  )
}

describe('createMaskSelection', () => {
  it('computes the bounding box of the selected pixels', () => {
    const data = new Uint8Array([0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0])
    const selection = createMaskSelection(data, 4, 3)

    expect(selection).toMatchObject({ x: 1, y: 1, width: 2, height: 2 })
    expect(selection?.mask?.data).toBe(data)
  })

  it('returns null when nothing is selected', () => {
    expect(createMaskSelection(new Uint8Array(6), 3, 2)).toBeNull()
  })
})

describe('createPolygonSelection', () => {
  it('selects the pixels whose center is inside a rectangle-shaped lasso', () => {
    const selection = createPolygonSelection(
      [
        { x: 1, y: 1 },
        { x: 4, y: 1 },
        { x: 4, y: 3 },
        { x: 1, y: 3 },
      ],
      5,
      4,
    )

    expect(maskMap(selection)).toEqual(['.....', '.###.', '.###.', '.....'])
    expect(selection).toMatchObject({ x: 1, y: 1, width: 3, height: 2 })
  })

  it('follows a triangle', () => {
    const selection = createPolygonSelection(
      [
        { x: 0, y: 0 },
        { x: 6, y: 0 },
        { x: 0, y: 6 },
      ],
      6,
      6,
    )

    // Pixel centers are at +0.5: row 0 is cut by the diagonal at x = 5.5.
    expect(maskMap(selection)).toEqual(['#####.', '####..', '###...', '##....', '#.....', '......'])
  })

  it('handles concave shapes and points outside the image', () => {
    // A "U": the notch between the arms stays unselected.
    const selection = createPolygonSelection(
      [
        { x: -2, y: 0 },
        { x: 2, y: 0 },
        { x: 2, y: 2 },
        { x: 3, y: 2 },
        { x: 3, y: 0 },
        { x: 9, y: 0 },
        { x: 9, y: 3 },
        { x: -2, y: 3 },
      ],
      5,
      3,
    )

    expect(maskMap(selection)).toEqual(['##.##', '##.##', '#####'])
  })

  it('returns null for degenerate lassos', () => {
    expect(
      createPolygonSelection(
        [
          { x: 0, y: 0 },
          { x: 3, y: 3 },
        ],
        4,
        4,
      ),
    ).toBeNull()
    expect(
      createPolygonSelection(
        [
          { x: 0, y: 1 },
          { x: 2, y: 1 },
          { x: 4, y: 1 },
        ],
        4,
        4,
      ),
    ).toBeNull()
  })
})
