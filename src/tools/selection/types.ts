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

export interface SelectionMask {
  width: number
  height: number
  data: Uint8Array
}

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
