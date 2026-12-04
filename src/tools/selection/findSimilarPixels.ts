/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** findSimilarPixels.ts
 */

export const MIN_COLOR_TOLERANCE = 0
export const MAX_COLOR_TOLERANCE = 255

interface SimilarPixelsOptions {
  x: number
  y: number
  tolerance: number
  // Contiguous: the 4-connected region around the seed. Global: every similar pixel.
  contiguous: boolean
  // Pixels that may be part of the result (e.g. inside the active selection).
  isAllowed?: (x: number, y: number) => boolean
}

// Channels premultiplied by alpha: fully transparent pixels all read as (0, 0, 0, 0),
// whatever RGB values an imported image kept under them.
function readPremultiplied(data: Uint8ClampedArray, index: number): number[] {
  const alpha = data[index + 3]

  return [
    (data[index] * alpha) / 255,
    (data[index + 1] * alpha) / 255,
    (data[index + 2] * alpha) / 255,
    alpha,
  ]
}

function createMatcher(data: Uint8ClampedArray, seedIndex: number, tolerance: number) {
  const seed = readPremultiplied(data, seedIndex)

  return (index: number): boolean =>
    readPremultiplied(data, index).every(
      (channel, channelIndex) => Math.abs(channel - seed[channelIndex]) <= tolerance,
    )
}

function clampTolerance(tolerance: number): number {
  return Math.max(MIN_COLOR_TOLERANCE, Math.min(MAX_COLOR_TOLERANCE, tolerance))
}

function findGlobal(
  imageData: ImageData,
  matches: (index: number) => boolean,
  isAllowed: (x: number, y: number) => boolean,
): Uint8Array {
  const { width, height } = imageData
  const region = new Uint8Array(width * height)

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixel = y * width + x

      if (isAllowed(x, y) && matches(pixel * 4)) {
        region[pixel] = 1
      }
    }
  }

  return region
}

function findContiguous(
  imageData: ImageData,
  seedPixel: number,
  matches: (index: number) => boolean,
  isAllowed: (x: number, y: number) => boolean,
): Uint8Array {
  const { width, height } = imageData
  const region = new Uint8Array(width * height)
  const visited = new Uint8Array(width * height)
  const stack = [seedPixel]

  visited[seedPixel] = 1

  while (stack.length > 0) {
    const pixel = stack.pop() as number

    if (!matches(pixel * 4)) {
      continue
    }

    region[pixel] = 1

    const x = pixel % width
    const y = (pixel - x) / width
    const neighbors: [number, number][] = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ]

    neighbors.forEach(([neighborX, neighborY]) => {
      const neighbor = neighborY * width + neighborX
      const isInside = neighborX >= 0 && neighborX < width && neighborY >= 0 && neighborY < height

      if (isInside && !visited[neighbor] && isAllowed(neighborX, neighborY)) {
        visited[neighbor] = 1
        stack.push(neighbor)
      }
    })
  }

  return region
}

// Pixels similar to the seed pixel (max difference over premultiplied RGBA channels
// <= tolerance), as a width * height array of 0 / 1. Returns null when the seed is
// outside the image or not allowed. Shared by the bucket fill and the magic wand.
export function findSimilarPixels(
  imageData: ImageData,
  options: SimilarPixelsOptions,
): Uint8Array | null {
  const { width, height } = imageData
  const seedX = Math.floor(options.x)
  const seedY = Math.floor(options.y)
  const isAllowed = options.isAllowed ?? (() => true)

  if (seedX < 0 || seedX >= width || seedY < 0 || seedY >= height || !isAllowed(seedX, seedY)) {
    return null
  }

  const seedPixel = seedY * width + seedX
  const matches = createMatcher(imageData.data, seedPixel * 4, clampTolerance(options.tolerance))

  return options.contiguous
    ? findContiguous(imageData, seedPixel, matches, isAllowed)
    : findGlobal(imageData, matches, isAllowed)
}
