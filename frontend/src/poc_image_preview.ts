export const defaultQuality = 82
export const previewMimeType = "image/jpeg"

type FileIdentity = Pick<File, "name" | "type">

export type CompressedPreview = {
  base64: string
  bytes: number
  height: number
  mimeType: string
  width: number
}

type NativeCompressionResponse =
  | {
    ok: true
    preview: CompressedPreview
  }
  | {
    ok: false
    error: string
  }

declare global {
  interface Window {
    picpackCompressPreview?: (sourceBase64: string, quality: number) => Promise<NativeCompressionResponse>
  }
}

export function isPreviewableImage(file: FileIdentity): boolean {
  return file.type.startsWith("image/") || /\.(bmp|gif|jpe?g|png|webp)$/i.test(file.name)
}

export function qualityLabel(quality: number): string {
  return `${Math.round(quality)}%`
}

export function formatFileSize(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"]
  let value = bytes
  let unitIndex = 0

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  if (unitIndex === 0) {
    return `${value} ${units[unitIndex]}`
  }

  const precision = value >= 10 ? 0 : 1
  return `${value.toFixed(precision)} ${units[unitIndex]}`
}

export function sizeChangeLabel(sourceBytes: number, previewBytes: number): string {
  if (sourceBytes <= 0) {
    return "unknown change"
  }

  const change = Math.round((1 - previewBytes / sourceBytes) * 100)

  if (change >= 0) {
    return `${change}% smaller`
  }

  return `${Math.abs(change)}% larger`
}

export async function compressImageForPreview(file: File, quality: number): Promise<CompressedPreview> {
  if (window.picpackCompressPreview === undefined) {
    throw new Error("Native preview compression is unavailable.")
  }

  const sourceBase64 = await fileToBase64(file)
  const response = await window.picpackCompressPreview(sourceBase64, clampQuality(quality))

  if (!response.ok) {
    throw new Error(response.error)
  }

  return response.preview
}

export function previewDataUrl(preview: CompressedPreview): string {
  return `data:${preview.mimeType};base64,${preview.base64}`
}

function clampQuality(quality: number): number {
  return Math.min(100, Math.max(1, Math.round(quality)))
}

async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x8000
  let binary = ""

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }

  return btoa(binary)
}
