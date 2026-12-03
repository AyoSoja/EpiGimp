/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** useFileDrop.ts
 */

 import { useEffect, useRef, useState } from 'react'

 interface FileDropActions {
   onFileDrop: (file: File) => void
   onInvalidDrop: (message: string) => void
 }
 
 function hasFiles(event: DragEvent): boolean {
   return Array.from(event.dataTransfer?.types ?? []).includes('Files')
 }
 
 // Listens on the whole window: dropping a file anywhere opens it, and the browser
 // default (Electron navigating to the dropped file) is always prevented.
 export function useFileDrop(actions: FileDropActions): boolean {
   const [isDraggingFile, setIsDraggingFile] = useState(false)
   const actionsRef = useRef(actions)
   // dragenter/dragleave fire for every child element crossed: count them.
   const dragDepthRef = useRef(0)
 
   useEffect(() => {
     actionsRef.current = actions
   }, [actions])
 
   useEffect(() => {
     const handleDragEnter = (event: DragEvent): void => {
       if (!hasFiles(event)) {
         return
       }
 
       event.preventDefault()
       dragDepthRef.current += 1
       setIsDraggingFile(true)
     }
 
     const handleDragOver = (event: DragEvent): void => {
       if (!hasFiles(event) || !event.dataTransfer) {
         return
       }
 
       event.preventDefault()
       event.dataTransfer.dropEffect = 'copy'
     }
 
     const handleDragLeave = (event: DragEvent): void => {
       if (!hasFiles(event)) {
         return
       }
 
       dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
 
       if (dragDepthRef.current === 0) {
         setIsDraggingFile(false)
       }
     }
 
     const handleDrop = (event: DragEvent): void => {
       if (!hasFiles(event)) {
         return
       }
 
       event.preventDefault()
       dragDepthRef.current = 0
       setIsDraggingFile(false)
 
       const files = Array.from(event.dataTransfer?.files ?? [])
 
       if (files.length !== 1) {
         actionsRef.current.onInvalidDrop('Drop a single PNG or JPEG image at a time.')
         return
       }
 
       actionsRef.current.onFileDrop(files[0])
     }
 
     window.addEventListener('dragenter', handleDragEnter)
     window.addEventListener('dragover', handleDragOver)
     window.addEventListener('dragleave', handleDragLeave)
     window.addEventListener('drop', handleDrop)
 
     return () => {
       window.removeEventListener('dragenter', handleDragEnter)
       window.removeEventListener('dragover', handleDragOver)
       window.removeEventListener('dragleave', handleDragLeave)
       window.removeEventListener('drop', handleDrop)
     }
   }, [])
 
   return isDraggingFile
 }