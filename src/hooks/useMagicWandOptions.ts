/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** useMagicWandOptions.ts
 */

 import { useState } from 'react'

 import { MAX_COLOR_TOLERANCE, MIN_COLOR_TOLERANCE } from '../tools/selection/findSimilarPixels'
 import type { MagicWandMode, MagicWandOptions } from '../tools/selection/types'
 
 const DEFAULT_MAGIC_WAND_TOLERANCE = 32
 
 export function useMagicWandOptions() {
   const [magicWandOptions, setMagicWandOptions] = useState<MagicWandOptions>({
     tolerance: DEFAULT_MAGIC_WAND_TOLERANCE,
     mode: 'contiguous',
   })
 
   const setMagicWandTolerance = (tolerance: number): void => {
     if (Number.isNaN(tolerance)) {
       return
     }
 
     setMagicWandOptions((options) => ({
       ...options,
       tolerance: Math.max(
         MIN_COLOR_TOLERANCE,
         Math.min(MAX_COLOR_TOLERANCE, Math.round(tolerance)),
       ),
     }))
   }
 
   const setMagicWandMode = (mode: MagicWandMode): void => {
     setMagicWandOptions((options) => ({ ...options, mode }))
   }
 
   return {
     magicWandOptions,
     setMagicWandTolerance,
     setMagicWandMode,
   }
 }
 