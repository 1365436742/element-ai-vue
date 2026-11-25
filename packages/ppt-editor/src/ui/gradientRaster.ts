import { zlibSync } from 'fflate'
import type { GradientPaint } from '../drawing/paint.js'

const size = 512
const cache = new Map<string, string>()
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i
  for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  return c >>> 0
})
function chunk(type: string, data: Uint8Array) {
  const bytes = new Uint8Array(data.length + 12)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, data.length)
  bytes.set(
    Array.from(type, (c) => c.charCodeAt(0)),
    4
  )
  bytes.set(data, 8)
  let crc = 0xffffffff
  for (const byte of bytes.subarray(4, bytes.length - 4))
    crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]!
  view.setUint32(bytes.length - 4, (crc ^ 0xffffffff) >>> 0)
  return bytes
}
function rgba(value: string): number[] {
  if (value.startsWith('#'))
    return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16)).concat(1)
  const values = value.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]
  return values.length === 4 ? values : [...values, 1]
}
/** One RGBA surface avoids antialias seams and double-compositing translucent rings.
 * The small bounded cache also shares backgrounds with slide thumbnails.
 */
export function rectangleGradientImage(paint: GradientPaint): string {
  const key = JSON.stringify(paint)
  const cached = cache.get(key)
  if (cached) return cached
  const stops = paint.stops.map((s) => ({ ...s, rgba: rgba(s.color) }))
  const raw = new Uint8Array(size * (size * 4 + 1))
  const { left, top, right, bottom } = paint.focus
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // A point belongs to the innermost interpolated focus rectangle containing it.
      const px = x / (size - 1),
        py = y / (size - 1)
      const t = Math.max(
        0,
        Math.min(
          1,
          left > 0 ? px / left : 1,
          right > 0 ? (1 - px) / right : 1,
          top > 0 ? py / top : 1,
          bottom > 0 ? (1 - py) / bottom : 1
        )
      )
      const position = 1 - t
      const after = stops.find((s) => s.offset >= position) ?? stops.at(-1)!
      const index = stops.indexOf(after)
      const before = stops[Math.max(0, index - 1)]!
      const f =
        after.offset === before.offset
          ? 0
          : Math.max(
              0,
              Math.min(
                1,
                (position - before.offset) / (after.offset - before.offset)
              )
            )
      const offset = y * (size * 4 + 1) + 1 + x * 4
      for (let channel = 0; channel < 4; channel++)
        raw[offset + channel] = Math.round(
          (before.rgba[channel]! +
            (after.rgba[channel]! - before.rgba[channel]!) * f) *
            (channel === 3 ? 255 : 1)
        )
    }
  }
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, size)
  view.setUint32(4, size)
  header[8] = 8
  header[9] = 6
  const chunks = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlibSync(raw, { level: 1 })),
    chunk('IEND', new Uint8Array()),
  ]
  let binary = ''
  for (const bytes of chunks)
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  const url = `data:image/png;base64,${btoa(binary)}`
  if (cache.size >= 32) cache.delete(cache.keys().next().value!)
  cache.set(key, url)
  return url
}
