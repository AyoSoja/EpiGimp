/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** SelectionOverlay.tsx
 */

import { useMemo } from 'react'

import { getMaskOutline } from '../../tools/selection/maskOutline'
import type { Selection, SelectionPoint } from '../../tools/selection/types'

import './SelectionOverlay.css'

export interface LassoPreview {
  points: SelectionPoint[]
  // Polygonal lasso: the pending edge follows the pointer.
  cursor: SelectionPoint | null
}

interface SelectionOverlayProps {
  width: number
  height: number
  selection: Selection | null
  lasso: LassoPreview | null
}

function toPointList(points: SelectionPoint[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ')
}

// Draws the selection border in document coordinates; the SVG is stretched to the
// zoomed canvas while strokes keep a 1 px screen width.
function SelectionOverlay({ width, height, selection, lasso }: SelectionOverlayProps) {
  const maskOutline = useMemo(() => (selection ? getMaskOutline(selection) : ''), [selection])

  const lassoPoints = lasso ? [...lasso.points, ...(lasso.cursor ? [lasso.cursor] : [])] : []

  return (
    <svg
      className="selection-overlay"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {selection && !selection.mask && (
        <rect
          className="selection-overlay__outline"
          data-testid="selection-outline"
          x={selection.x}
          y={selection.y}
          width={selection.width}
          height={selection.height}
        />
      )}

      {maskOutline && (
        <path
          className="selection-overlay__outline"
          data-testid="selection-outline"
          d={maskOutline}
        />
      )}

      {lassoPoints.length > 0 && (
        <>
          <polyline className="selection-overlay__lasso" points={toPointList(lassoPoints)} />

          {lasso?.cursor && (
            <circle
              className="selection-overlay__start"
              cx={lasso.points[0].x}
              cy={lasso.points[0].y}
              r={Math.max(width, height) / 200}
            />
          )}
        </>
      )}
    </svg>
  )
}

export default SelectionOverlay
