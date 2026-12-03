/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** loadRasterImage.ts
 */

 import { MAX_DOCUMENT_SIZE } from '../constants/document'
 import { createLayer } from '../layers/createLayer'
 import type { RasterDocument } from '../types/RasterDocument'
 import { areValidDocumentDimensions } from './documentDimensions'
 import { ImageFileError, validateImageFile } from './imageFileFormat'
 
 async function decodeImage(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<ImageBitmap> {
   try {
     return await createImageBitmap(new Blob([bytes]))
   } catch {
     throw new ImageFileError(`"${name}" could not be decoded. The image data is corrupted.`)
   }
 }
 
 export async function loadRasterImage(
   name: string,
   data: number[] | Uint8Array<ArrayBuffer>,
 ): Promise<RasterDocument> {
   const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
 
   validateImageFile(name, bytes)
 
   const bitmap = await decodeImage(name, bytes)
 
   try {
     if (!areValidDocumentDimensions(bitmap.width, bitmap.height)) {
       throw new ImageFileError(
         `"${name}" is too large (${bitmap.width} × ${bitmap.height} px). The maximum size is ${MAX_DOCUMENT_SIZE} × ${MAX_DOCUMENT_SIZE} px.`,
       )
     }
 
     const canvas = document.createElement('canvas')
     canvas.width = bitmap.width
     canvas.height = bitmap.height
 
     const context = canvas.getContext('2d')
 
     if (!context) {
       throw new Error('Unable to create image context')
     }
 
     context.drawImage(bitmap, 0, 0)
 
     const imageData = context.getImageData(0, 0, bitmap.width, bitmap.height)
     const layer = createLayer(bitmap.width, bitmap.height, 'Background', imageData)
 
     return {
       id: crypto.randomUUID(),
       name,
       width: bitmap.width,
       height: bitmap.height,
       layers: [layer],
       activeLayerId: layer.id,
     }
   } finally {
     bitmap.close()
   }
 }