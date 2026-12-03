/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** ExportJpegDialog.tsx
 */

 import { useState } from 'react'
 import {
   DEFAULT_JPEG_QUALITY,
   MAX_JPEG_QUALITY,
   MIN_JPEG_QUALITY,
 } from '../../constants/imageFiles'
 import './ExportJpegDialog.css'
 
 interface ExportJpegDialogProps {
   isOpen: boolean
   onClose: () => void
   onExport: (quality: number) => void
 }
 
 function isValidQuality(quality: number): boolean {
   return Number.isInteger(quality) && quality >= MIN_JPEG_QUALITY && quality <= MAX_JPEG_QUALITY
 }
 
 // The component stays mounted while closed, so the last quality used is kept.
 function ExportJpegDialog({ isOpen, onClose, onExport }: ExportJpegDialogProps) {
   const [quality, setQuality] = useState(DEFAULT_JPEG_QUALITY)
 
   if (!isOpen) {
     return null
   }
 
   const isValid = isValidQuality(quality)
 
   const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
     event.preventDefault()
 
     if (!isValid) {
       return
     }
 
     onClose()
     onExport(quality)
   }
 
   const handleKeyDown = (event: React.KeyboardEvent): void => {
     if (event.key === 'Escape') {
       onClose()
     }
   }
 
   return (
     <div className="export-jpeg-dialog__backdrop">
       <section
         className="export-jpeg-dialog"
         role="dialog"
         aria-modal="true"
         aria-labelledby="export-jpeg-title"
         onKeyDown={handleKeyDown}
       >
         <h2 id="export-jpeg-title">Export as JPEG</h2>
 
         <form onSubmit={handleSubmit}>
           <label className="export-jpeg-dialog__field">
             <span>Quality</span>
 
             <div className="export-jpeg-dialog__quality">
               <input
                 type="range"
                 aria-label="JPEG quality slider"
                 min={MIN_JPEG_QUALITY}
                 max={MAX_JPEG_QUALITY}
                 value={isValid ? quality : DEFAULT_JPEG_QUALITY}
                 onChange={(event) => setQuality(Number(event.target.value))}
               />
 
               <input
                 type="number"
                 aria-label="JPEG quality"
                 min={MIN_JPEG_QUALITY}
                 max={MAX_JPEG_QUALITY}
                 value={quality}
                 onChange={(event) => setQuality(Number(event.target.value))}
                 autoFocus
               />
             </div>
           </label>
 
           <p className="export-jpeg-dialog__hint">
             Higher quality gives a larger file. JPEG has no transparency: transparent areas are
             exported on a white background.
           </p>
 
           {!isValid && (
             <p className="export-jpeg-dialog__error">
               Quality must be a whole number between {MIN_JPEG_QUALITY} and {MAX_JPEG_QUALITY}.
             </p>
           )}
 
           <div className="export-jpeg-dialog__actions">
             <button type="button" onClick={onClose}>
               Cancel
             </button>
 
             <button type="submit" disabled={!isValid}>
               Export
             </button>
           </div>
         </form>
       </section>
     </div>
   )
 }
 
 export default ExportJpegDialog