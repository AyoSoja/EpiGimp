/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** types.ts
 */

export interface RectangleSelection {
  x: number
  y: number
  width: number
  height: number
}

// Per-pixel coverage over the whole document: data[y * width + x] is 1 when selected.
export interface SelectionMask {
  width: number
  height: number
  data: Uint8Array
}

// x, y, width and height are the bounding box. Without a mask the selection is that
// rectangle; with a mask (lasso, magic wand) only the masked pixels are selected.
export interface Selection extends RectangleSelection {
  mask?: SelectionMask
}

export interface SelectionPoint {
  x: number
  y: number
}

export type MagicWandMode = 'contiguous' | 'global'

export interface MagicWandOptions {
  tolerance: number
  mode: MagicWandMode
}
