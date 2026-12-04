/*
 ** EPITECH PROJECT, 2026
 ** EpiGimp
 ** File description:
 ** imageFileFormat.test.ts
 */

import { describe, expect, it } from 'vitest'

import {
  ImageFileError,
  detectImageFormat,
  getExportFileName,
  isSupportedImageFileName,
  validateImageFile,
} from './imageFileFormat'

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])
const TEXT_BYTES = new TextEncoder().encode('hello world')

describe('isSupportedImageFileName', () => {
  it('accepts png, jpg and jpeg in any case', () => {
    expect(isSupportedImageFileName('photo.png')).toBe(true)
    expect(isSupportedImageFileName('photo.JPG')).toBe(true)
    expect(isSupportedImageFileName('my.photo.jpeg')).toBe(true)
  })

  it('rejects other or missing extensions', () => {
    expect(isSupportedImageFileName('photo.gif')).toBe(false)
    expect(isSupportedImageFileName('notes.txt')).toBe(false)
    expect(isSupportedImageFileName('png')).toBe(false)
  })
})

describe('detectImageFormat', () => {
  it('detects formats from the file signature', () => {
    expect(detectImageFormat(PNG_BYTES)).toBe('png')
    expect(detectImageFormat(JPEG_BYTES)).toBe('jpeg')
  })

  it('returns null for unknown or truncated content', () => {
    expect(detectImageFormat(TEXT_BYTES)).toBeNull()
    expect(detectImageFormat(PNG_BYTES.slice(0, 4))).toBeNull()
    expect(detectImageFormat(new Uint8Array())).toBeNull()
  })
})

describe('validateImageFile', () => {
  it('returns the format of a valid image', () => {
    expect(validateImageFile('a.png', PNG_BYTES)).toBe('png')
    expect(validateImageFile('a.jpg', JPEG_BYTES)).toBe('jpeg')
  })

  it('trusts the content over a mismatched supported extension', () => {
    expect(validateImageFile('a.png', JPEG_BYTES)).toBe('jpeg')
  })

  it('explains an unsupported extension', () => {
    expect(() => validateImageFile('a.gif', PNG_BYTES)).toThrow(ImageFileError)
    expect(() => validateImageFile('a.gif', PNG_BYTES)).toThrow(/"a\.gif" is not a supported image/)
  })

  it('explains an empty file', () => {
    expect(() => validateImageFile('a.png', new Uint8Array())).toThrow('"a.png" is empty.')
  })

  it('explains content that is not an image', () => {
    expect(() => validateImageFile('fake.png', TEXT_BYTES)).toThrow(
      /"fake\.png" is not a valid PNG or JPEG image/,
    )
  })
})

describe('getExportFileName', () => {
  it('replaces the extension of the document name', () => {
    expect(getExportFileName('holiday.jpeg', 'png')).toBe('holiday.png')
    expect(getExportFileName('logo.png', 'jpeg')).toBe('logo.jpg')
    expect(getExportFileName('Untitled', 'png')).toBe('Untitled.png')
  })

  it('falls back to a default name', () => {
    expect(getExportFileName('', 'png')).toBe('epigimp-export.png')
    expect(getExportFileName('.png', 'jpeg')).toBe('epigimp-export.jpg')
  })
})
