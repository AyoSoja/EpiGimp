/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** selectionBounds.test.ts
 */

import { describe, expect, it } from 'vitest'

import { createMaskSelection } from './createMaskSelection'
import { isPixelSelected, keepInsideSelection } from './selectionBounds'

// 3×1 selection mask: only the middle pixel is selected.
const MIDDLE = createMaskSelection(new Uint8Array([0, 1, 0]), 3, 1)

describe('isPixelSelected', () => {
  it('accepts every pixel without a selection', () => {
    expect(isPixelSelected(null, 99, 99)).toBe(true)
  })

  it('uses the rectangle of a plain selection', () => {
    const selection = { x: 1, y: 1, width: 2, height: 1 }

    expect(isPixelSelected(selection, 1, 1)).toBe(true)
    expect(isPixelSelected(selection, 2, 1)).toBe(true)
    expect(isPixelSelected(selection, 3, 1)).toBe(false)
    expect(isPixelSelected(selection, 1, 0)).toBe(false)
  })

  it('uses the mask of a lasso / magic wand selection', () => {
    expect(isPixelSelected(MIDDLE, 0, 0)).toBe(false)
    expect(isPixelSelected(MIDDLE, 1, 0)).toBe(true)
    expect(isPixelSelected(MIDDLE, 2, 0)).toBe(false)
  })
})

describe('keepInsideSelection', () => {
  it('restores the pixels outside the mask', () => {
    const original = new ImageData(new Uint8ClampedArray(12), 3, 1)
    const result = new ImageData(new Uint8ClampedArray(12).fill(200), 3, 1)

    keepInsideSelection(original, result, MIDDLE)

    expect(Array.from(result.data)).toEqual([0, 0, 0, 0, 200, 200, 200, 200, 0, 0, 0, 0])
  })
})
