/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** CanvasWorkspace.tsx
 */

import { useEffect, useRef, useState } from 'react'

import { createImageDataCanvas, readCanvasImageData } from '../createImageDataCanvas'
import type { ImageDataCanvas } from '../createImageDataCanvas'
import { getCanvasCoordinates } from '../getCanvasCoordinates'
import type { CanvasCoordinates } from '../getCanvasCoordinates'
import SelectionOverlay from '../SelectionOverlay/SelectionOverlay'
import type { LassoPreview } from '../SelectionOverlay/SelectionOverlay'
import { hexToRgb } from '../../colors/colorConversion'
import { compositeLayers } from '../../layers/compositeLayers'
import type { Layer } from '../../layers/types'
import { applyDragTool } from '../../tools/applyDragTool'
import { setColorSample } from '../../tools/colorPicker/colorSample'
import { pickCanvasColor } from '../../tools/colorPicker/pickCanvasColor'
import { drawStroke } from '../../tools/drawStroke'
import { floodFill } from '../../tools/fill/floodFill'
import { createPolygonSelection } from '../../tools/selection/createMaskSelection'
import { selectByColor } from '../../tools/selection/magicWand'
import { hasArea } from '../../tools/selection/selectionBounds'
import type { Selection, SelectionPoint } from '../../tools/selection/types'
import { isDragTool, isSelectionTool } from '../../tools/toolDefinitions'
import type { ToolSettings } from '../../tools/toolSettings'
import type { ToolId } from '../../tools/types'
import type { RasterDocument } from '../../types/RasterDocument'

import './CanvasWorkspace.css'

interface CanvasWorkspaceProps {
  document: RasterDocument | null
  zoom: number
  activeTool: ToolId
  toolSettings: ToolSettings
  selection: Selection | null
  onImageDataChange: (imageData: ImageData) => void
  onForegroundColorChange: (color: string) => void
  onBackgroundColorChange: (color: string) => void
  onSelectionChange: (selection: Selection | null) => void
  onEditStart: () => void
}

interface DragState {
  start: CanvasCoordinates
  baseImageData: ImageData
  result: ImageData | null
  pendingEnd: { point: CanvasCoordinates; constrain: boolean } | null
  frameId: number | null
}

// Screen distance (px) under which a click on the first polygon point closes it.
const POLYGON_CLOSE_DISTANCE = 8

// The picker reads pixels back on every hover move: keep the display canvas CPU-readable.
function getDisplayContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return canvas.getContext('2d', { willReadFrequently: true })
}

function CanvasWorkspace({
  document,
  zoom,
  activeTool,
  toolSettings,
  selection,
  onImageDataChange,
  onForegroundColorChange,
  onBackgroundColorChange,
  onSelectionChange,
  onEditStart,
}: CanvasWorkspaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const strokeCanvasRef = useRef<ImageDataCanvas | null>(null)
  const lastPointRef = useRef<CanvasCoordinates | null>(null)

  const selectionStartRef = useRef<CanvasCoordinates | null>(null)

  const dragRef = useRef<DragState | null>(null)

  // Lasso being drawn (free or polygonal); committed as a selection when closed.
  // Tagged with its tool: switching tools drops it without an extra render.
  const [lassoState, setLassoState] = useState<{ tool: ToolId; preview: LassoPreview } | null>(null)
  const lasso = lassoState?.tool === activeTool ? lassoState.preview : null
  const setLasso = (preview: LassoPreview | null): void => {
    setLassoState(preview ? { tool: activeTool, preview } : null)
  }
  // Free lasso points, kept in a ref so that pointer up always sees the latest move.
  const freeLassoPointsRef = useRef<SelectionPoint[] | null>(null)

  // Document the current stroke/drag started from: any other document change while
  // the pointer is down (undo, redo…) invalidates the pixels being edited.
  const interactionDocumentRef = useRef<RasterDocument | null>(null)

  const activeSelection = hasArea(selection) ? selection : null

  const getActiveLayer = (): Layer | null => {
    if (!document) {
      return null
    }

    return document.layers.find((layer) => layer.id === document.activeLayerId) ?? null
  }

  const renderDocument = (temporaryActiveLayer?: ImageData): void => {
    if (!document || !canvasRef.current) {
      return
    }

    const context = getDisplayContext(canvasRef.current)

    if (!context) {
      return
    }

    const layers = temporaryActiveLayer
      ? document.layers.map((layer) =>
          layer.id === document.activeLayerId
            ? {
                ...layer,
                imageData: temporaryActiveLayer,
              }
            : layer,
        )
      : document.layers

    compositeLayers(context, layers, document.width, document.height)
  }

  const cancelPixelInteraction = (): void => {
    const drag = dragRef.current

    if (drag?.frameId != null) {
      cancelAnimationFrame(drag.frameId)
    }

    dragRef.current = null
    strokeCanvasRef.current = null
    lastPointRef.current = null
    interactionDocumentRef.current = null
  }

  useEffect(() => {
    if (interactionDocumentRef.current && interactionDocumentRef.current !== document) {
      cancelPixelInteraction()
    }

    if (!document || !canvasRef.current) {
      return
    }

    const context = getDisplayContext(canvasRef.current)

    if (!context) {
      return
    }

    compositeLayers(context, document.layers, document.width, document.height)
  }, [document])

  useEffect(() => {
    setColorSample(null)
    freeLassoPointsRef.current = null
  }, [activeTool])

  const finishLasso = (points: SelectionPoint[]): void => {
    setLasso(null)

    if (!document) {
      return
    }

    // A lasso too small to enclose a pixel clears the selection, as a click does.
    onSelectionChange(createPolygonSelection(points, document.width, document.height))
  }

  // Polygonal lasso keys: Enter closes, Escape cancels, Backspace removes the last point.
  useEffect(() => {
    if (activeTool !== 'polygon-select' || !lasso) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Enter') {
        finishLasso(lasso.points)
      } else if (event.key === 'Escape') {
        setLasso(null)
      } else if (event.key === 'Backspace') {
        setLasso(lasso.points.length > 1 ? { ...lasso, points: lasso.points.slice(0, -1) } : null)
      } else {
        return
      }

      event.preventDefault()
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  const commitImageData = (imageData: ImageData): void => {
    onEditStart()
    onImageDataChange(imageData)
  }

  const drawActiveStroke = (from: CanvasCoordinates, to: CanvasCoordinates): void => {
    if (!strokeCanvasRef.current) {
      return
    }

    drawStroke(strokeCanvasRef.current.context, {
      from,
      to,
      size: activeTool === 'brush' ? toolSettings.brush.size : toolSettings.eraser.size,
      color: toolSettings.colors.foreground,
      erase: activeTool === 'eraser',
    })

    renderDocument(readCanvasImageData(strokeCanvasRef.current))
  }

  const createSelection = (start: CanvasCoordinates, end: CanvasCoordinates): Selection => {
    return {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(end.x - start.x),
      height: Math.abs(end.y - start.y),
    }
  }

  const pickColor = (event: React.PointerEvent<HTMLCanvasElement>, point: CanvasCoordinates) => {
    const context = getDisplayContext(event.currentTarget)
    const color = context ? pickCanvasColor(context, point) : null

    if (!color) {
      return
    }

    if (event.ctrlKey || event.metaKey) {
      onBackgroundColorChange(color)
    } else {
      onForegroundColorChange(color)
    }
  }

  const fillAt = (point: CanvasCoordinates): void => {
    const activeLayer = getActiveLayer()

    if (!activeLayer) {
      return
    }

    const result = floodFill(activeLayer.imageData, {
      x: point.x,
      y: point.y,
      color: hexToRgb(toolSettings.colors.foreground),
      tolerance: toolSettings.fill.tolerance,
      selection: activeSelection,
    })

    if (result) {
      commitImageData(result)
    }
  }

  const selectSimilarColors = (point: CanvasCoordinates): void => {
    const activeLayer = getActiveLayer()

    if (activeLayer) {
      onSelectionChange(
        selectByColor(activeLayer.imageData, point.x, point.y, toolSettings.magicWand),
      )
    }
  }

  const screenDistance = (from: SelectionPoint, to: SelectionPoint): number =>
    Math.hypot(to.x - from.x, to.y - from.y) * (zoom / 100)

  // Click: add a point. Click on the first point: close the polygon.
  const addPolygonPoint = (point: CanvasCoordinates): void => {
    if (!lasso) {
      onSelectionChange(null)
      setLasso({ points: [point], cursor: point })
      return
    }

    const { points } = lasso

    if (points.length >= 3 && screenDistance(points[0], point) <= POLYGON_CLOSE_DISTANCE) {
      finishLasso(points)
      return
    }

    // The second click of a double-click lands on the point just added.
    if (screenDistance(points[points.length - 1], point) < 1) {
      return
    }

    setLasso({ points: [...points, point], cursor: point })
  }

  const handleDoubleClick = (): void => {
    if (activeTool === 'polygon-select' && lasso) {
      finishLasso(lasso.points)
    }
  }

  // Selection tools only react to the primary button. Returns true when handled.
  const handleSelectionPointerDown = (
    event: React.PointerEvent<HTMLCanvasElement>,
    point: CanvasCoordinates,
  ): boolean => {
    const canvas = event.currentTarget

    if (activeTool === 'rectangle-select') {
      canvas.setPointerCapture(event.pointerId)
      selectionStartRef.current = point
      onSelectionChange({ x: point.x, y: point.y, width: 0, height: 0 })
      return true
    }

    if (activeTool === 'free-select') {
      canvas.setPointerCapture(event.pointerId)
      freeLassoPointsRef.current = [point]
      onSelectionChange(null)
      setLasso({ points: [point], cursor: null })
      return true
    }

    if (activeTool === 'polygon-select') {
      addPolygonPoint(point)
      return true
    }

    if (activeTool === 'magic-wand') {
      selectSimilarColors(point)
      return true
    }

    return false
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    const canvas = event.currentTarget
    const point = getCanvasCoordinates(event, canvas)

    if (isSelectionTool(activeTool)) {
      if (event.button === 0) {
        handleSelectionPointerDown(event, point)
      }
      return
    }

    if (activeTool === 'color-picker') {
      pickColor(event, point)
      return
    }

    // Fill and drag tools only react to the primary button (no accidental right-click fill).
    const isPrimaryButton = event.button === 0

    if (activeTool === 'bucket-fill') {
      if (isPrimaryButton) {
        fillAt(point)
      }
      return
    }

    const activeLayer = getActiveLayer()

    if (!activeLayer || (isDragTool(activeTool) && !isPrimaryButton)) {
      return
    }

    canvas.setPointerCapture(event.pointerId)
    interactionDocumentRef.current = document

    if (isDragTool(activeTool)) {
      dragRef.current = {
        start: point,
        baseImageData: activeLayer.imageData,
        result: null,
        pendingEnd: null,
        frameId: null,
      }
      return
    }

    onEditStart()
    strokeCanvasRef.current = createImageDataCanvas(activeLayer.imageData)
    lastPointRef.current = point
    drawActiveStroke(point, point)
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    const canvas = event.currentTarget
    const point = getCanvasCoordinates(event, canvas)

    if (activeTool === 'color-picker') {
      const context = getDisplayContext(canvas)

      setColorSample(context ? pickCanvasColor(context, point) : null)
      return
    }

    if (selectionStartRef.current) {
      onSelectionChange(createSelection(selectionStartRef.current, point))
      return
    }

    const freeLassoPoints = freeLassoPointsRef.current

    if (freeLassoPoints) {
      const lastPoint = freeLassoPoints[freeLassoPoints.length - 1]

      // Skip sub-pixel moves: they only make the polygon heavier.
      if (Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y) >= 0.5) {
        freeLassoPoints.push(point)
        setLasso({ points: [...freeLassoPoints], cursor: null })
      }
      return
    }

    if (activeTool === 'polygon-select' && lasso) {
      setLasso({ ...lasso, cursor: point })
      return
    }

    const drag = dragRef.current

    if (drag) {
      drag.pendingEnd = { point, constrain: event.shiftKey }
      drag.frameId ??= requestAnimationFrame(() => updateDragPreview(drag))
      return
    }

    if (strokeCanvasRef.current && lastPointRef.current) {
      drawActiveStroke(lastPointRef.current, point)
      lastPointRef.current = point
    }
  }

  const finishStroke = (): void => {
    const strokeCanvas = strokeCanvasRef.current

    strokeCanvasRef.current = null
    lastPointRef.current = null
    interactionDocumentRef.current = null

    if (strokeCanvas) {
      onImageDataChange(readCanvasImageData(strokeCanvas))
    }
  }

  // Recomputes the drag result at most once per frame (gradients cover the whole image).
  const updateDragPreview = (drag: DragState): void => {
    drag.frameId = null

    if (!drag.pendingEnd || !isDragTool(activeTool)) {
      return
    }

    drag.result = applyDragTool(
      activeTool,
      drag.baseImageData,
      { start: drag.start, end: drag.pendingEnd.point, constrain: drag.pendingEnd.constrain },
      toolSettings,
      activeSelection,
    )
    drag.pendingEnd = null

    if (dragRef.current === drag) {
      renderDocument(drag.result ?? drag.baseImageData)
    }
  }

  const finishDrag = (commit: boolean): void => {
    const drag = dragRef.current

    dragRef.current = null
    interactionDocumentRef.current = null

    if (!drag) {
      return
    }

    if (drag.frameId !== null) {
      cancelAnimationFrame(drag.frameId)
    }

    if (drag.pendingEnd) {
      updateDragPreview(drag)
    }

    if (commit && drag.result) {
      commitImageData(drag.result)
    } else {
      renderDocument()
    }
  }

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    selectionStartRef.current = null

    const freeLassoPoints = freeLassoPointsRef.current

    if (freeLassoPoints) {
      freeLassoPointsRef.current = null
      finishLasso(freeLassoPoints)
      return
    }

    // Honor Shift pressed or released after the last move.
    if (dragRef.current) {
      dragRef.current.pendingEnd = {
        point: getCanvasCoordinates(event, event.currentTarget),
        constrain: event.shiftKey,
      }
    }

    finishDrag(true)
    finishStroke()
  }

  const handlePointerCancel = (): void => {
    selectionStartRef.current = null

    if (freeLassoPointsRef.current) {
      freeLassoPointsRef.current = null
      setLasso(null)
    }
    finishDrag(false)
    finishStroke()
  }

  const handlePointerLeave = (): void => {
    if (activeTool === 'color-picker') {
      setColorSample(null)
    }
  }

  const zoomScale = zoom / 100

  return (
    <main className="canvas-workspace">
      {document ? (
        <div
          className="canvas-workspace__document"
          style={{
            width: `${document.width * zoomScale}px`,
            height: `${document.height * zoomScale}px`,
          }}
        >
          <canvas
            ref={canvasRef}
            className={`canvas-workspace__canvas canvas-workspace__canvas--${activeTool}`}
            width={document.width}
            height={document.height}
            style={{
              width: `${document.width * zoomScale}px`,
              height: `${document.height * zoomScale}px`,
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onPointerLeave={handlePointerLeave}
            onDoubleClick={handleDoubleClick}
          />

          <SelectionOverlay
            width={document.width}
            height={document.height}
            selection={activeSelection}
            lasso={lasso}
          />
        </div>
      ) : (
        <p className="canvas-workspace__empty">No document open</p>
      )}
    </main>
  )
}

export default CanvasWorkspace
