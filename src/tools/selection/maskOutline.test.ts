/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** maskOutline.test.ts
 */

import { describe, expect, it } from 'vitest'

import { createMaskSelection } from './createMaskSelection'
import { getMaskOutline } from './maskOutline'

describe('getMaskOutline', () => {
  it('draws the four sides of a selected block', () => {
    // 4×3 image, 2×2 block selected at (1, 1).
    const data = new Uint8Array([0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0])
    const selection = createMaskSelection(data, 4, 3)!

    expect(getMaskOutline(selection)).toBe('M1 1H3M1 3H3M1 1V3M3 1V3')
  })

  it('outlines holes and separate pieces', () => {
    // Two pixels separated by a gap: two squares, the gap is not outlined.
    const selection = createMaskSelection(new Uint8Array([1, 0, 1]), 3, 1)!

    expect(getMaskOutline(selection)).toBe('M0 0H1M2 0H3M0 1H1M2 1H3M0 0V1M1 0V1M2 0V1M3 0V1')
  })

  it('is empty for a rectangle selection without mask', () => {
    expect(getMaskOutline({ x: 0, y: 0, width: 2, height: 2 })).toBe('')
  })
})
