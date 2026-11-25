import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OfficeDocument } from '../src/core/index.js'
import { EditorController } from '../src/controller.js'
import {
  importPresentation,
  importPresentationFromUrl,
  importPresentationFromFile,
  importPresentationFromStream,
  importPresentationFromEvents,
  importSlides,
  insertImageFromFile,
  replaceObjectResource,
} from '../src/import.js'
import type { GenerationEvent, PptSource } from '../src/types.js'

const png = () =>
  new Blob(
    [
      Uint8Array.from(
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII=',
          'base64'
        )
      ),
    ],
    { type: 'image/png' }
  )

test('presentation wrappers forward source objects and errors without browser globals', async () => {
  const sources: PptSource[] = []
  const controller = {
    async open(source: PptSource) {
      sources.push(source)
    },
  }
  const file = new Blob(['presentation'])
  const request = { headers: { Authorization: 'test' } }
  const stream = new ReadableStream<Uint8Array>()
  async function* events(): AsyncIterable<GenerationEvent> {}
  const eventSource = events()
  await importPresentation(controller, { type: 'new', title: 'Standalone' })
  await importPresentationFromUrl(
    controller,
    'https://example.test/deck.pptx',
    request
  )
  await importPresentationFromFile(controller, file)
  await importPresentationFromStream(controller, stream, 'deck.pptx')
  await importPresentationFromEvents(controller, eventSource, 'append')
  assert.deepEqual(sources, [
    { type: 'new', title: 'Standalone' },
    { type: 'url', url: 'https://example.test/deck.pptx', request },
    { type: 'file', file },
    { type: 'binary-stream', stream, fileName: 'deck.pptx' },
    { type: 'events', events: eventSource, mode: 'append' },
  ])
  const error = Error('open failed')
  await assert.rejects(
    importPresentation(
      {
        async open() {
          throw error
        },
      },
      file
    ),
    (e) => e === error
  )
})

test('file, stream, events and slide imports work without a mounted editor', async () => {
  const editor = new EditorController()
  const source = OfficeDocument.create('Imported')
  source.execute({ type: 'slide.add' })
  const bytes = source.export()
  await importPresentationFromFile(editor, bytes.slice().buffer as ArrayBuffer)
  assert.equal(editor.getState().scene.title, 'Imported')
  assert.equal(editor.getState().scene.slides.length, 2)
  await importPresentationFromStream(
    editor,
    new ReadableStream({
      start(c) {
        c.enqueue(bytes)
        c.close()
      },
    }),
    'stream.pptx'
  )
  assert.equal(editor.getState().scene.slides.length, 2)
  async function* events(): AsyncIterable<GenerationEvent> {
    yield { type: 'generation.start', sessionId: 'imports', seq: 0 }
    yield {
      type: 'command',
      sessionId: 'imports',
      seq: 1,
      command: { type: 'slide.add' },
    }
    yield { type: 'generation.complete', sessionId: 'imports', seq: 2 }
  }
  await importPresentationFromEvents(editor, events(), 'append')
  assert.equal(editor.getState().scene.slides.length, 3)
  const result = await importSlides(editor, bytes, ['ppt/slides/slide1.xml'])
  assert.equal(result.changed, true)
  assert.equal(editor.getState().scene.slides.length, 4)
  await assert.rejects(
    importPresentationFromUrl(editor, 'javascript:bad'),
    /protocol/
  )
})

test('explicit image frames avoid bitmap APIs and preserve image data and command results', async () => {
  const editor = new EditorController()
  const part = editor.getState().scene.slides[0]!.part
  const frame = { x: 11, y: 22, width: 33, height: 44 }
  const result = await insertImageFromFile(editor, part, png(), {
    name: 'Standalone image',
    frame,
  })
  assert.ok(result.ref)
  const object = editor
    .getState()
    .scene.slides[0]!.objects.find((o) => o.id === result.ref!.id)!
  assert.equal(object.name, 'Standalone image')
  assert.equal(object.width, 33)
  assert.equal(object.y, 22)
  assert.equal(
    (await replaceObjectResource(editor, result.ref!, png())).changed,
    true
  )
})

test('image helper rejects unsupported and oversized input and respects readonly', async () => {
  const editor = new EditorController({ editable: false })
  const part = editor.getState().scene.slides[0]!.part
  await assert.rejects(
    insertImageFromFile(editor, part, png(), {
      frame: { x: 0, y: 0, width: 10, height: 10 },
    }),
    /read.only/i
  )
  await assert.rejects(
    importSlides(editor, OfficeDocument.create().export()),
    /read.only/i
  )
  await assert.rejects(
    replaceObjectResource(editor, { part, id: '1' }, png()),
    /read.only/i
  )
  const writable = new EditorController()
  await assert.rejects(
    insertImageFromFile(
      writable,
      part,
      new Blob(['bad'], { type: 'image/svg+xml' })
    ),
    /PNG/
  )
  await assert.rejects(
    insertImageFromFile(
      writable,
      part,
      new Blob([new Uint8Array(20 * 1024 * 1024 + 1)], { type: 'image/png' })
    ),
    /20 MB/
  )
})

test('default image sizing uses scene width and closes bitmap after command failure', async () => {
  const previous = globalThis.createImageBitmap
  let closes = 0
  globalThis.createImageBitmap = (async () => ({
    width: 2000,
    height: 1000,
    close() {
      closes++
    },
  })) as typeof createImageBitmap
  try {
    const editor = new EditorController()
    const part = editor.getState().scene.slides[0]!.part
    const result = await insertImageFromFile(editor, part, png())
    const object = editor
      .getState()
      .scene.slides[0]!.objects.find((o) => o.id === result.ref!.id)!
    assert.equal(object.width, editor.getState().scene.width * 0.6)
    assert.equal(object.height, object.width / 2)
    assert.equal(closes, 1)
    await assert.rejects(
      insertImageFromFile(editor, 'missing-part', png()),
      /Missing part/
    )
    assert.equal(closes, 2)
  } finally {
    if (previous) globalThis.createImageBitmap = previous
    else delete (globalThis as any).createImageBitmap
  }
})

test('resource reads propagate failures and cannot target a changed document', async () => {
  const editor = new EditorController()
  const part = editor.getState().scene.slides[0]!.part
  const result = await insertImageFromFile(editor, part, png(), {
    frame: { x: 0, y: 0, width: 10, height: 10 },
  })
  const broken = png()
  const failure = Error('file read failed')
  broken.arrayBuffer = async () => {
    throw failure
  }
  await assert.rejects(
    replaceObjectResource(editor, result.ref!, broken),
    (e) => e === failure
  )
  const stale = png()
  stale.arrayBuffer = async () => {
    await editor.execute({ type: 'slide.add' })
    return png().arrayBuffer()
  }
  await assert.rejects(
    replaceObjectResource(editor, result.ref!, stale),
    /文档已变化/
  )
  const corrupt = new Blob(['invalid PNG'], { type: 'image/png' })
  await assert.rejects(
    replaceObjectResource(editor, result.ref!, corrupt),
    /signature|PNG|asset/i
  )
})

test('bitmap decoding failures propagate without inserting objects', async () => {
  const previous = globalThis.createImageBitmap
  const failure = Error('decode failed')
  globalThis.createImageBitmap = async () => {
    throw failure
  }
  try {
    const editor = new EditorController()
    const part = editor.getState().scene.slides[0]!.part
    await assert.rejects(
      insertImageFromFile(editor, part, png()),
      (e) => e === failure
    )
    assert.equal(editor.getState().scene.slides[0]!.objects.length, 0)
  } finally {
    if (previous) globalThis.createImageBitmap = previous
    else delete (globalThis as any).createImageBitmap
  }
})

test('image file reads cannot insert into a replacement document reusing slide paths', async () => {
  const editor = new EditorController()
  const part = editor.getState().scene.slides[0]!.part
  let release!: () => void
  let reading!: () => void
  const started = new Promise<void>((resolve) => {
    reading = resolve
  })
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const file = png()
  file.arrayBuffer = async () => {
    reading()
    await gate
    return png().arrayBuffer()
  }
  const insertion = insertImageFromFile(editor, part, file, {
    frame: { x: 0, y: 0, width: 10, height: 10 },
  })
  await started
  await editor.open({ type: 'new', title: 'Replacement' })
  assert.equal(editor.getState().scene.slides[0]!.part, part)
  release()
  await assert.rejects(insertion, /文档已变化/)
  assert.equal(editor.getState().scene.title, 'Replacement')
  assert.equal(editor.getState().scene.slides[0]!.objects.length, 0)
})

test('slide import uses source slide paths and invalid selections roll back', async () => {
  const editor = new EditorController()
  const source = OfficeDocument.create('Source')
  source.execute({ type: 'slide.add', name: 'Source second' })
  const data = source.export()
  const result = await importSlides(editor, data, ['ppt/slides/slide2.xml'])
  assert.equal(editor.getState().scene.slides.at(-1)!.name, 'Source second')
  assert.equal(editor.getState().scene.slides.at(-1)!.part, result.part)
  const before = await (await editor.exportFile()).arrayBuffer()
  await assert.rejects(
    importSlides(editor, data, [
      'ppt/slides/slide2.xml',
      'ppt/slides/missing.xml',
    ]),
    /Source slide not found/
  )
  assert.deepEqual(await (await editor.exportFile()).arrayBuffer(), before)
  await assert.rejects(importSlides(editor, data, []), /No slides selected/)
  await importSlides(editor, data)
  assert.equal(editor.getState().scene.slides.length, 4)
  assert.deepEqual(data, source.export())
})
