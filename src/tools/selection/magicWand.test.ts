/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** magicWand.test.ts
 */

import { describe, expect, it } from 'vitest'

import { selectByColor } from './magicWand'
import type { Selection } from './types'

const PALETTE: Record<string, number[]> = {
  '.': [255, 255, 255, 255],
  '#': [0, 0, 0, 255],
  g: [240, 240, 240, 255],
}

function imageFrom(rows: string[]): ImageData {
  const data = new Uint8ClampedArray(
    rows.flatMap((row) => row.split('').flatMap((c) => PALETTE[c])),
  )

  return new ImageData(data, rows[0].length, rows.length)
}

function maskMap(selection: Selection | null): string[] {
  const mask = selection?.mask

  if (!mask) {
    return []
  }

  return Array.from({ length: mask.height }, (_, y) =>
    Array.from(mask.data.slice(y * mask.width, (y + 1) * mask.width), (value) =>
      value === 1 ? 'S' : '-',
    ).join(''),
  )
}

// Two white areas separated by a black wall, with a light gray pixel on the left.
const IMAGE = imageFrom(['.g#..', '..#..', '..#..'])

describe('selectByColor', () => {
  it('contiguous mode selects only the connected area', () => {
    const selection = selectByColor(IMAGE, 0, 0, { tolerance: 0, mode: 'contiguous' })

    expect(maskMap(selection)).toEqual(['S----', 'SS---', 'SS---'])
    expect(selection).toMatchObject({ x: 0, y: 0, width: 2, height: 3 })
  })

  it('global mode selects every similar pixel of the image', () => {
    const selection = selectByColor(IMAGE, 0, 0, { tolerance: 0, mode: 'global' })

    expect(maskMap(selection)).toEqual(['S--SS', 'SS-SS', 'SS-SS'])
  })

  it('tolerance includes close colors', () => {
    const selection = selectByColor(IMAGE, 0, 0, { tolerance: 15, mode: 'contiguous' })

    expect(maskMap(selection)).toEqual(['SS---', 'SS---', 'SS---'])
  })

  it('a maximum tolerance selects everything', () => {
    const selection = selectByColor(IMAGE, 0, 0, { tolerance: 255, mode: 'contiguous' })

    expect(maskMap(selection)).toEqual(['SSSSS', 'SSSSS', 'SSSSS'])
  })

  it('returns null outside the image', () => {
    expect(selectByColor(IMAGE, -1, 0, { tolerance: 0, mode: 'global' })).toBeNull()
    expect(selectByColor(IMAGE, 5, 0, { tolerance: 0, mode: 'global' })).toBeNull()
  })
})
