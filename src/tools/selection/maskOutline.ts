/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** maskOutline.ts
 */

import type { Selection, SelectionMask } from './types'

function isSet(mask: SelectionMask, x: number, y: number): boolean {
  return (
    x >= 0 && x < mask.width && y >= 0 && y < mask.height && mask.data[y * mask.width + x] === 1
  )
}

// Appends one "M … H …" / "M … V …" segment per run of consecutive boundary edges.
function appendRuns(
  commands: string[],
  length: number,
  isEdge: (position: number) => boolean,
  segment: (from: number, to: number) => string,
): void {
  let runStart = -1

  for (let position = 0; position <= length; position += 1) {
    const edge = position < length && isEdge(position)

    if (edge && runStart === -1) {
      runStart = position
    } else if (!edge && runStart !== -1) {
      commands.push(segment(runStart, position))
      runStart = -1
    }
  }
}

// SVG path (document pixel units) of the borders between selected and unselected
// pixels of a lasso / magic wand selection. Only the bounding box is scanned.
export function getMaskOutline(selection: Selection): string {
  const { mask } = selection

  if (!mask) {
    return ''
  }

  const startX = selection.x
  const startY = selection.y
  const endX = selection.x + selection.width
  const endY = selection.y + selection.height
  const commands: string[] = []

  // Horizontal edges on the line between rows y - 1 and y.
  for (let y = startY; y <= endY; y += 1) {
    appendRuns(
      commands,
      endX - startX,
      (offset) => isSet(mask, startX + offset, y - 1) !== isSet(mask, startX + offset, y),
      (from, to) => `M${startX + from} ${y}H${startX + to}`,
    )
  }

  // Vertical edges on the line between columns x - 1 and x.
  for (let x = startX; x <= endX; x += 1) {
    appendRuns(
      commands,
      endY - startY,
      (offset) => isSet(mask, x - 1, startY + offset) !== isSet(mask, x, startY + offset),
      (from, to) => `M${x} ${startY + from}V${startY + to}`,
    )
  }

  return commands.join('')
}
