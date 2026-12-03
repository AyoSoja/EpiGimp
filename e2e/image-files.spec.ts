/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** image-files.spec.ts
 */

 import { expect, test } from '@playwright/test'
 import type { Page } from '@playwright/test'
 
 interface SavedImage {
   data: number[]
   format: string
   defaultName: string
 }
 
 // Replaces the Electron bridge: records exported bytes instead of opening a Save dialog.
 async function stubElectronApi(page: Page) {
   await page.addInitScript(() => {
     const saved: unknown[] = []
 
     Object.assign(window, {
       savedImages: saved,
       electronAPI: {
         ping: async () => 'pong',
         openImage: async () => null,
         readImage: async () => ({ name: '', data: [] }),
         saveImage: async (data: number[], format: string, defaultName: string) => {
           saved.push({ data, format, defaultName })
           return true
         },
       },
     })
   })
 }
 
 // Builds a 4×2 image (left half opaque red, right half transparent) and drops it.
 async function dropGeneratedImage(page: Page, name: string, mimeType: string) {
   await page.evaluate(
     async ([fileName, type]) => {
       const canvas = document.createElement('canvas')
       canvas.width = 4
       canvas.height = 2
       const context = canvas.getContext('2d')!
       context.fillStyle = '#ff0000'
       context.fillRect(0, 0, 2, 2)
 
       const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), type))
       const transfer = new DataTransfer()
       transfer.items.add(new File([blob], fileName, { type }))
 
       window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: transfer }))
       window.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer }))
     },
     [name, mimeType],
   )
 }
 
 async function dropBytes(page: Page, name: string, text: string) {
   await page.evaluate(
     ([fileName, content]) => {
       const transfer = new DataTransfer()
       transfer.items.add(new File([content], fileName))
       window.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer }))
     },
     [name, text],
   )
 }
 
 function savedImages(page: Page): Promise<SavedImage[]> {
   return page.evaluate(() => (window as unknown as { savedImages: SavedImage[] }).savedImages)
 }
 
 async function openFileMenuItem(page: Page, label: RegExp) {
   await page.getByRole('button', { name: /^File$/ }).click()
   await page.getByRole('button', { name: label }).click()
 }
 
 test.beforeEach(async ({ page }) => {
   await stubElectronApi(page)
   await page.goto('/')
 })
 
 test('dropping a PNG opens it with its size and transparency', async ({ page }) => {
   await dropGeneratedImage(page, 'sprite.png', 'image/png')
 
   await expect(page.getByText('4 × 2 px')).toBeVisible()
 
   const [opaque, transparent] = await page.evaluate(() => {
     const context = document.querySelector('canvas')!.getContext('2d')!
     return [
       Array.from(context.getImageData(0, 0, 1, 1).data),
       Array.from(context.getImageData(3, 0, 1, 1).data),
     ]
   })
 
   expect(opaque).toEqual([255, 0, 0, 255])
   expect(transparent[3]).toBe(0)
 })
 
 test('dropping a JPEG opens it', async ({ page }) => {
   await dropGeneratedImage(page, 'photo.jpg', 'image/jpeg')
 
   await expect(page.getByText('4 × 2 px')).toBeVisible()
   await expect(page.getByRole('alert')).toHaveCount(0)
 })
 
 test('invalid files show a clear error and keep the current document', async ({ page }) => {
   await dropGeneratedImage(page, 'sprite.png', 'image/png')
   await expect(page.getByText('4 × 2 px')).toBeVisible()
 
   await dropBytes(page, 'notes.txt', 'hello')
   await expect(page.getByRole('alert')).toContainText('"notes.txt" is not a supported image')
 
   await dropBytes(page, 'fake.png', 'not really a png')
   await expect(page.getByRole('alert')).toContainText('"fake.png" is not a valid PNG or JPEG image')
 
   await dropBytes(page, 'empty.jpg', '')
   await expect(page.getByRole('alert')).toContainText('"empty.jpg" is empty.')
 
   await expect(page.getByText('4 × 2 px')).toBeVisible()
 
   await page.getByRole('button', { name: 'Dismiss error' }).click()
   await expect(page.getByRole('alert')).toHaveCount(0)
 })
 
 test('PNG export keeps transparency', async ({ page }) => {
   await dropGeneratedImage(page, 'sprite.png', 'image/png')
   await expect(page.getByText('4 × 2 px')).toBeVisible()
 
   await openFileMenuItem(page, /^Export PNG/)
   await expect.poll(async () => (await savedImages(page)).length).toBe(1)
 
   const [image] = await savedImages(page)
   expect(image.format).toBe('png')
   expect(image.defaultName).toBe('sprite.png')
 
   const alpha = await page.evaluate(async (data) => {
     const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)]))
     const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
     const context = canvas.getContext('2d')!
     context.drawImage(bitmap, 0, 0)
     return [context.getImageData(0, 0, 1, 1).data[3], context.getImageData(3, 0, 1, 1).data[3]]
   }, image.data)
 
   expect(alpha).toEqual([255, 0])
 })
 
 test('JPEG export uses the chosen quality', async ({ page }) => {
   await page.getByRole('button', { name: /^File$/ }).click()
   await page.getByRole('button', { name: /^New/ }).click()
   await page.locator('form input[type=number]').nth(0).fill('300')
   await page.locator('form input[type=number]').nth(1).fill('300')
   await page.locator('form button[type=submit]').click()
 
   // Detailed strokes make the JPEG size depend on the quality.
   await page.locator('.toolbar button', { hasText: /^Brush$/ }).click()
   const box = (await page.locator('canvas').boundingBox())!
   await page.mouse.move(box.x + 10, box.y + 10)
   await page.mouse.down()
   for (let step = 0; step < 30; step += 1) {
     await page.mouse.move(box.x + 10 + ((step * 37) % 280), box.y + 10 + ((step * 53) % 280))
   }
   await page.mouse.up()
 
   const exportWithQuality = async (quality: string) => {
     await openFileMenuItem(page, /^Export JPEG/)
     const dialog = page.getByRole('dialog', { name: 'Export as JPEG' })
     await dialog.getByLabel('JPEG quality', { exact: true }).fill(quality)
     await dialog.getByRole('button', { name: 'Export' }).click()
     await expect(dialog).toHaveCount(0)
   }
 
   await exportWithQuality('100')
   await exportWithQuality('5')
   await expect.poll(async () => (await savedImages(page)).length).toBe(2)
 
   const [high, low] = await savedImages(page)
   expect(high.format).toBe('jpeg')
   expect(high.defaultName).toBe('Untitled.jpg')
   expect(high.data.slice(0, 3)).toEqual([0xff, 0xd8, 0xff])
   expect(low.data.length).toBeLessThan(high.data.length)
 })
 
 test('the JPEG dialog rejects an out-of-range quality', async ({ page }) => {
   await dropGeneratedImage(page, 'sprite.png', 'image/png')
   await expect(page.getByText('4 × 2 px')).toBeVisible()
 
   await openFileMenuItem(page, /^Export JPEG/)
   const dialog = page.getByRole('dialog', { name: 'Export as JPEG' })
   await dialog.getByLabel('JPEG quality', { exact: true }).fill('0')
 
   await expect(dialog.getByText(/Quality must be a whole number between 1 and 100/)).toBeVisible()
   await expect(dialog.getByRole('button', { name: 'Export' })).toBeDisabled()
 })