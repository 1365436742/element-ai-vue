import { unzlibSync } from 'fflate'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { VNode } from 'vue'
import { paintDefinition } from '../src/ui/paint.js'
import { shapeContent } from '../src/ui/shape.js'
import type { GradientPaint } from '../src/drawing/paint.js'
import type { SceneObject } from '../src/types.js'
const kids = (v: VNode) => v.children as VNode[]
const gradient: GradientPaint = {
  kind: 'gradient',
  stops: [
    { offset: 0, color: 'rgba(20,40,60,0.5)' },
    { offset: 1, color: 'rgba(100,120,140,0.5)' },
  ],
  focus: { left: 0.25, top: 0.25, right: 0.25, bottom: 0.25 },
  tile: { left: 0, top: 0, right: 0, bottom: 0 },
}
test('sample shape12 solidDmnd uses filled diamonds and pct5 has five percent foreground area', () => {
  const pattern = (preset: string) =>
    paintDefinition(
      { kind: 'pattern', preset, foreground: '#ffff00', background: '#000000' },
      'p'
    )
  const diamond = kids(pattern('solidDmnd'))[1]!
  assert.equal(diamond.type, 'path')
  assert.match(diamond.props!.d, /L4 8/)
  assert.equal(diamond.props!.fill, '#ffff00')
  const dot = kids(pattern('pct5'))[1]!
  assert.equal(dot.type, 'rect')
  assert.equal((dot.props!.width * dot.props!.height) / 64, 0.05)
})
test('compound gradient faces use separately shaded stops retaining alpha', () => {
  const shape = shapeContent({
    width: 100,
    height: 100,
    paint: gradient,
    paths: ['norm', 'lighten', 'darken'].map((fill) => ({
      d: 'M0 0',
      fill,
      stroke: false,
    })),
  } as SceneObject)
  const defs = kids(kids(shape)[0]!)
  assert.equal(defs.filter((v) => v?.type === 'linearGradient').length, 3)
  assert.deepEqual(
    defs.slice(0, 3).map((v) => kids(v)[0]!.props!['stop-color']),
    ['rgba(20,40,60,0.5)', 'rgba(114,126,138,0.5)', 'rgba(12,24,36,0.5)']
  )
  assert.equal(
    new Set(
      kids(shape)
        .slice(1)
        .map((v) => v.props!.fill)
    ).size,
    3
  )
})
test('compound rgba solid faces preserve alpha and 20 percent less shading', () => {
  const shape = shapeContent({
    width: 100,
    height: 100,
    fill: 'rgba(20,40,60,0.3)',
    paths: ['norm', 'lightenLess', 'darken'].map((fill) => ({
      d: 'M0 0',
      fill,
      stroke: false,
    })),
  } as SceneObject)
  assert.deepEqual(
    kids(shape)
      .slice(1)
      .map((v) => v.props!.fill),
    ['rgba(20,40,60,0.3)', 'rgba(67,83,99,0.3)', 'rgba(12,24,36,0.3)']
  )
})
test('pattern colors and image RGB transfer shade without changing alpha', () => {
  const pattern = paintDefinition(
    {
      kind: 'pattern',
      preset: 'solidDmnd',
      foreground: 'rgba(20,40,60,0.2)',
      background: 'rgba(100,120,140,0.7)',
    },
    'pattern',
    'lighten'
  )
  assert.equal(kids(pattern)[0]!.props!.fill, 'rgba(162,174,186,0.7)')
  assert.equal(kids(pattern)[1]!.props!.fill, 'rgba(114,126,138,0.2)')
  for (const mode of ['lighten', 'darkenLess']) {
    const image = paintDefinition(
      { kind: 'image', src: 'data:image/png;base64,AA==' },
      'image',
      mode
    )
    const filter = kids(image)[0]!,
      transfer = kids(filter)[0]!,
      channels = kids(transfer)
    assert.equal(filter.props!['color-interpolation-filters'], 'sRGB')
    assert.deepEqual(
      channels.map((c) => c.type),
      ['feFuncR', 'feFuncG', 'feFuncB']
    )
    assert.ok(
      channels.every(
        (c) =>
          c.props!.slope === (mode === 'lighten' ? 0.6 : 0.8) &&
          c.props!.intercept === (mode === 'lighten' ? 0.4 : 0)
      )
    )
    assert.equal(kids(image)[1]!.props!.filter, 'url(#image-shade)')
  }
})
test('rect gradient is one seam-free RGBA surface preserving translucent stops', () => {
  const definition = paintDefinition({ ...gradient, path: 'rect' }, 'p')
  const nodes = kids(definition)
  assert.equal(nodes.length, 1)
  assert.equal(nodes[0]!.type, 'image')
  const bytes = Buffer.from(nodes[0]!.props!.href.split(',')[1], 'base64')
  let offset = 8
  const data: Uint8Array[] = []
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset)
    if (bytes.toString('ascii', offset + 4, offset + 8) === 'IDAT')
      data.push(bytes.subarray(offset + 8, offset + 8 + length))
    offset += length + 12
  }
  const pixels = unzlibSync(Buffer.concat(data))
  const pixel = (x: number, y: number) =>
    Array.from(pixels.subarray(y * 2049 + 1 + x * 4, y * 2049 + 5 + x * 4))
  assert.deepEqual(pixel(0, 0), [100, 120, 140, 128])
  assert.deepEqual(pixel(256, 256), [20, 40, 60, 128])
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++)
      assert.equal(pixels[y * 2049 + 4 + x * 4], 128)
  assert.equal(
    kids(paintDefinition({ ...gradient, path: 'rect' }, 'again'))[0]!.props!
      .href,
    nodes[0]!.props!.href
  )
})
