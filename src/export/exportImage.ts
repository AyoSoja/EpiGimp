/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** exportImage.ts
 */

 import { DEFAULT_JPEG_QUALITY, MAX_JPEG_QUALITY, MIN_JPEG_QUALITY } from '../constants/imageFiles'
 import { compositeLayers } from '../layers/compositeLayers'
 import type { RasterDocument } from '../types/RasterDocument'
 import { getExportFileName } from '../utils/imageFileFormat'
 import type { ImageFileFormat } from '../utils/imageFileFormat'
 
 function createCompositionCanvas(rasterDocument: RasterDocument): HTMLCanvasElement {
   const canvas = document.createElement('canvas')
 
   canvas.width = rasterDocument.width
   canvas.height = rasterDocument.height
 
   const context = canvas.getContext('2d')
 
   if (!context) {
     throw new Error('Unable to create export context')
   }
 
   compositeLayers(context, rasterDocument.layers, rasterDocument.width, rasterDocument.height)
 
   return canvas
 }
 
 function createJpegCanvas(compositionCanvas: HTMLCanvasElement): HTMLCanvasElement {
   const canvas = document.createElement('canvas')
 
   canvas.width = compositionCanvas.width
   canvas.height = compositionCanvas.height
 
   const context = canvas.getContext('2d')
 
   if (!context) {
     throw new Error('Unable to create JPEG export context')
   }
 
   context.fillStyle = '#ffffff'
   context.fillRect(0, 0, canvas.width, canvas.height)
 
   context.drawImage(compositionCanvas, 0, 0)
 
   return canvas
 }
 
 function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
   return new Promise((resolve, reject) => {
     canvas.toBlob(
       (blob) => {
         if (!blob) {
           reject(new Error('Unable to encode exported image'))
           return
         }
 
         resolve(blob)
       },
       type,
       quality,
     )
   })
 }
 
 // Converts a 1–100 quality percentage into the 0–1 encoder quality.
 export function toEncoderQuality(quality: number): number {
   const clampedQuality = Math.min(MAX_JPEG_QUALITY, Math.max(MIN_JPEG_QUALITY, Math.round(quality)))
 
   return clampedQuality / 100
 }
 
 async function saveCanvas(
   canvas: HTMLCanvasElement,
   rasterDocument: RasterDocument,
   mimeType: string,
   format: ImageFileFormat,
   quality?: number,
 ): Promise<boolean> {
   const blob = await canvasToBlob(canvas, mimeType, quality)
   const data = Array.from(new Uint8Array(await blob.arrayBuffer()))
 
   return window.electronAPI.saveImage(data, format, getExportFileName(rasterDocument.name, format))
 }
 
 export async function exportPng(rasterDocument: RasterDocument): Promise<boolean> {
   const canvas = createCompositionCanvas(rasterDocument)
 
   return saveCanvas(canvas, rasterDocument, 'image/png', 'png')
 }
 
 // quality is a percentage (1–100), as shown in the export dialog.
 export async function exportJpeg(
   rasterDocument: RasterDocument,
   quality = DEFAULT_JPEG_QUALITY,
 ): Promise<boolean> {
   const compositionCanvas = createCompositionCanvas(rasterDocument)
   const jpegCanvas = createJpegCanvas(compositionCanvas)
 
   return saveCanvas(jpegCanvas, rasterDocument, 'image/jpeg', 'jpeg', toEncoderQuality(quality))
 }