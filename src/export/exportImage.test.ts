/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** exportImage.test.ts
 */

import { describe, expect, it } from 'vitest'

import { toEncoderQuality } from './exportImage'

describe('toEncoderQuality', () => {
  it('maps a percentage to the 0–1 encoder range', () => {
    expect(toEncoderQuality(100)).toBe(1)
    expect(toEncoderQuality(92)).toBe(0.92)
    expect(toEncoderQuality(1)).toBe(0.01)
  })

  it('clamps and rounds out-of-range values', () => {
    expect(toEncoderQuality(0)).toBe(0.01)
    expect(toEncoderQuality(150)).toBe(1)
    expect(toEncoderQuality(49.6)).toBe(0.5)
  })
})
