/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** types.ts
 */

export type ShapeToolId = 'line' | 'rectangle' | 'ellipse'

export type DragToolId = 'gradient' | ShapeToolId

export type SelectionToolId = 'rectangle-select' | 'free-select' | 'polygon-select' | 'magic-wand'

export type ToolId =
  'brush' | 'eraser' | 'color-picker' | 'bucket-fill' | SelectionToolId | DragToolId

export interface ToolDefinition {
  id: ToolId
  label: string
  description: string
}
