/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** selection-tools.spec.ts
 */

import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

type Point = [number, number]
type Rgba = [number, number, number, number]

const GREEN: Rgba = [0, 170, 0, 255]
const YELLOW: Rgba = [255, 255, 0, 255]

// Coordinates are document pixels (zoom 100%).
function editor(page: Page) {
  const canvas = page.locator('canvas')
  const outline = page.getByTestId('selection-outline')

  const screenPoint = async ([x, y]: Point) => {
    const box = await canvas.boundingBox()

    if (!box) {
      throw new Error('Canvas is not visible')
    }

    return { x: box.x + x, y: box.y + y }
  }

  const selectTool = async (label: string) => {
    await page.locator('.toolbar button', { hasText: new RegExp(`^${label}$`) }).click()
  }

  const setColor = async (target: 'foreground' | 'background', hex: string) => {
    const hexInput = page.locator('.color-panel__hex input')

    await page.getByLabel(new RegExp(`Edit ${target} color`)).click()
    await hexInput.fill(hex)
    await hexInput.blur()
  }

  const click = async (point: Point) => {
    const target = await screenPoint(point)
    await page.mouse.click(target.x, target.y)
  }

  return {
    outline,
    selectTool,
    setColor,
    click,

    async newDocument(width: number, height: number) {
      await page.goto('/')
      await page.getByRole('button', { name: /^File$/ }).click()
      await page.getByRole('button', { name: /^New/ }).click()
      await page.locator('form input[type=number]').nth(0).fill(String(width))
      await page.locator('form input[type=number]').nth(1).fill(String(height))
      await page.locator('form button[type=submit]').click()
    },

    // Presses at the first point, moves through the others, releases at the last.
    async trace(points: Point[]) {
      const [first, ...rest] = points
      const start = await screenPoint(first)

      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      for (const point of rest) {
        const target = await screenPoint(point)
        await page.mouse.move(target.x, target.y, { steps: 8 })
      }
      await page.mouse.up()
    },

    async drag(from: Point, to: Point) {
      const start = await screenPoint(from)
      const end = await screenPoint(to)

      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 5 })
      await page.mouse.up()
    },

    async setTolerance(value: number) {
      await page.getByLabel('Tolerance value').fill(String(value))
    },

    // Paints every selected pixel green: a one-color gradient covers the whole selection,
    // even its disconnected parts (a fill would only spread from the clicked point).
    async paintSelection() {
      await setColor('foreground', '#00aa00')
      await setColor('background', '#00aa00')
      await selectTool('Gradient')
      const start = await screenPoint([0, 0])
      const end = await screenPoint([10, 0])
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 2 })
      await page.mouse.up()
    },

    // Fills from `point` with green (tolerance 255), limited to the selection.
    async fillSelection(point: Point) {
      await setColor('foreground', '#00aa00')
      await selectTool('Fill')
      await page.getByLabel('Tolerance value').fill('255')
      await click(point)
    },

    async pixel([x, y]: Point): Promise<Rgba> {
      return page.evaluate(
        ([px, py]) => {
          const context = document.querySelector('canvas')?.getContext('2d')
          return Array.from(context?.getImageData(px, py, 1, 1).data ?? []) as Rgba
        },
        [x, y],
      )
    },
  }
}

test.beforeEach(async ({ page }) => {
  const app = editor(page)

  await app.newDocument(300, 200)
  await app.setColor('background', '#ffff00')
})

test.describe('lasso', () => {
  test('free lasso limits the fill to the drawn shape', async ({ page }) => {
    const app = editor(page)

    await app.selectTool('Lasso')
    await app.trace([
      [20, 20],
      [220, 20],
      [20, 180],
    ])
    await expect(app.outline).toBeVisible()

    await app.fillSelection([40, 40])

    expect(await app.pixel([40, 40])).toEqual(GREEN)
    expect(await app.pixel([100, 60])).toEqual(GREEN)
    // Inside the bounding box but outside the triangle.
    expect((await app.pixel([200, 160]))[3]).toBe(0)
    expect((await app.pixel([250, 40]))[3]).toBe(0)
  })

  test('polygonal lasso closes on the first point and limits the gradient', async ({ page }) => {
    const app = editor(page)

    await app.selectTool('Polygon')
    // Diamond centered at (150, 100).
    await app.click([150, 20])
    await app.click([250, 100])
    await app.click([150, 180])
    await app.click([50, 100])
    await expect(app.outline).toHaveCount(0) // still drawing
    await app.click([151, 21]) // first point: closes

    await expect(app.outline).toBeVisible()

    await app.selectTool('Gradient')
    await app.drag([50, 100], [250, 100])

    expect((await app.pixel([150, 100]))[3]).toBe(255)
    // Corners of the bounding box stay untouched.
    expect((await app.pixel([60, 30]))[3]).toBe(0)
    expect((await app.pixel([240, 170]))[3]).toBe(0)
  })

  test('polygonal lasso: Enter closes, Escape cancels', async ({ page }) => {
    const app = editor(page)

    await app.selectTool('Polygon')
    await app.click([20, 20])
    await app.click([120, 20])
    await app.click([120, 120])
    await page.keyboard.press('Escape')
    await expect(app.outline).toHaveCount(0)
    await expect(page.locator('.selection-overlay__lasso')).toHaveCount(0)

    await app.click([20, 20])
    await app.click([120, 20])
    await app.click([120, 120])
    await page.keyboard.press('Enter')
    await expect(app.outline).toBeVisible()

    await app.fillSelection([110, 30])
    expect(await app.pixel([110, 30])).toEqual(GREEN)
    expect((await app.pixel([30, 110]))[3]).toBe(0) // other half of the square
  })

  test('crop keeps the bounding box of a lasso selection', async ({ page }) => {
    const app = editor(page)

    await app.selectTool('Lasso')
    // Vertical right edge: the bounding box is exactly 100 × 80.
    await app.trace([
      [50, 40],
      [150, 40],
      [150, 60],
      [50, 120],
    ])
    await page.getByRole('button', { name: 'Crop' }).click()

    await expect(page.getByText('100 × 80 px')).toBeVisible()
  })
})

test.describe('magic wand', () => {
  // Two separate yellow squares, plus a near-yellow square touching the right one.
  async function drawSquares(page: Page) {
    const app = editor(page)

    await app.selectTool('Rect')
    await page.locator('.tool-options select').selectOption('fill')
    await app.drag([20, 20], [80, 80])
    await app.drag([120, 20], [180, 80])
    await app.setColor('background', '#f0ff00')
    await app.drag([180, 20], [240, 80])
  }

  test('contiguous mode selects the clicked area only', async ({ page }) => {
    const app = editor(page)

    await drawSquares(page)
    await app.selectTool('Wand')
    await app.setTolerance(0)
    await app.click([50, 50])
    await expect(app.outline).toBeVisible()

    await app.paintSelection()

    expect(await app.pixel([50, 50])).toEqual(GREEN)
    expect(await app.pixel([150, 50])).toEqual(YELLOW)
  })

  test('global mode selects every similar pixel', async ({ page }) => {
    const app = editor(page)

    await drawSquares(page)
    await app.selectTool('Wand')
    await app.setTolerance(0)
    await page.locator('.tool-options select').selectOption('global')
    await app.click([50, 50])

    await app.paintSelection()

    expect(await app.pixel([50, 50])).toEqual(GREEN)
    expect(await app.pixel([150, 50])).toEqual(GREEN)
    expect(await app.pixel([210, 50])).toEqual([240, 255, 0, 255]) // different color
  })

  test('tolerance extends the selection to close colors', async ({ page }) => {
    const app = editor(page)

    await drawSquares(page)
    await app.selectTool('Wand')
    await app.setTolerance(20)
    await app.click([150, 50])

    await app.paintSelection()

    expect(await app.pixel([150, 50])).toEqual(GREEN)
    expect(await app.pixel([210, 50])).toEqual(GREEN)
    expect(await app.pixel([50, 50])).toEqual(YELLOW) // not contiguous
  })

  test('clicking on transparency selects the empty area', async ({ page }) => {
    const app = editor(page)

    await drawSquares(page)
    await app.selectTool('Wand')
    await app.setTolerance(0)
    await app.click([5, 5])

    await app.paintSelection()

    expect(await app.pixel([150, 150])).toEqual(GREEN)
    expect(await app.pixel([50, 50])).toEqual(YELLOW)
  })
})
