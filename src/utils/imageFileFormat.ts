/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** imageFileFormat.ts
 */

 import { SUPPORTED_IMAGE_EXTENSIONS } from '../constants/imageFiles'

 export type ImageFileFormat = 'png' | 'jpeg'
 
 // Error whose message is meant to be shown as-is to the user.
 export class ImageFileError extends Error {
   constructor(message: string) {
     super(message)
     this.name = 'ImageFileError'
   }
 }
 
 const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
 const JPEG_SIGNATURE = [0xff, 0xd8, 0xff]
 
 const SUPPORTED_FORMATS_LABEL = 'PNG or JPEG'
 
 function startsWith(bytes: Uint8Array, signature: number[]): boolean {
   return bytes.length >= signature.length && signature.every((byte, index) => bytes[index] === byte)
 }
 
 export function getFileExtension(fileName: string): string {
   const dotIndex = fileName.lastIndexOf('.')
 
   return dotIndex === -1 ? '' : fileName.slice(dotIndex + 1).toLowerCase()
 }
 
 export function isSupportedImageFileName(fileName: string): boolean {
   return (SUPPORTED_IMAGE_EXTENSIONS as readonly string[]).includes(getFileExtension(fileName))
 }
 
 // Identifies the format from the file content, whatever its extension says.
 export function detectImageFormat(bytes: Uint8Array): ImageFileFormat | null {
   if (startsWith(bytes, PNG_SIGNATURE)) {
     return 'png'
   }
 
   if (startsWith(bytes, JPEG_SIGNATURE)) {
     return 'jpeg'
   }
 
   return null
 }
 
 // Throws an ImageFileError describing why the file cannot be opened.
 export function validateImageFile(fileName: string, bytes: Uint8Array): ImageFileFormat {
   if (!isSupportedImageFileName(fileName)) {
     throw new ImageFileError(
       `"${fileName}" is not a supported image. Only ${SUPPORTED_FORMATS_LABEL} files (.png, .jpg, .jpeg) can be opened.`,
     )
   }
 
   if (bytes.length === 0) {
     throw new ImageFileError(`"${fileName}" is empty.`)
   }
 
   const format = detectImageFormat(bytes)
 
   if (!format) {
     throw new ImageFileError(
       `"${fileName}" is not a valid ${SUPPORTED_FORMATS_LABEL} image. The file may be corrupted or have the wrong extension.`,
     )
   }
 
   return format
 }
 
 export function getExportFileName(documentName: string, format: ImageFileFormat): string {
   const extension = format === 'jpeg' ? 'jpg' : 'png'
   const dotIndex = documentName.lastIndexOf('.')
   const baseName = (dotIndex >= 0 ? documentName.slice(0, dotIndex) : documentName).trim()
 
   return `${baseName || 'epigimp-export'}.${extension}`
 }