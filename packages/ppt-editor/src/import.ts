import type {
  Frame,
  GenerationEvent,
  ObjectRef,
  PptEditorHandle,
  PptSource,
} from './types.js'

type PresentationImporter = Pick<PptEditorHandle, 'open'>
type CommandImporter = Pick<PptEditorHandle, 'execute'>
type ImageImporter = Pick<PptEditorHandle, 'execute' | 'getState'>

/** Open any supported presentation source without mounting editor UI. */
export async function importPresentation(
  controller: PresentationImporter,
  source: PptSource
): Promise<void> {
  await controller.open(source)
}

export async function importPresentationFromUrl(
  controller: PresentationImporter,
  url: string,
  request?: RequestInit
): Promise<void> {
  await importPresentation(controller, { type: 'url', url, request })
}

export async function importPresentationFromFile(
  controller: PresentationImporter,
  file: File | Blob | ArrayBuffer
): Promise<void> {
  await importPresentation(controller, { type: 'file', file })
}

export async function importPresentationFromStream(
  controller: PresentationImporter,
  stream: ReadableStream<Uint8Array>,
  fileName: string
): Promise<void> {
  await importPresentation(controller, {
    type: 'binary-stream',
    stream,
    fileName,
  })
}

export async function importPresentationFromEvents(
  controller: PresentationImporter,
  events: AsyncIterable<GenerationEvent>,
  mode?: 'replace' | 'append'
): Promise<void> {
  await importPresentation(controller, { type: 'events', events, mode })
}

export async function importSlides(
  controller: CommandImporter,
  data: Uint8Array,
  slideParts?: string[]
) {
  return controller.execute({ type: 'slides.import', data, slideParts })
}

function requireWritable(controller: ImageImporter) {
  const state = controller.getState()
  if (!state.editable)
    throw new Error('Editor is read-only while loading or generating')
  return state
}

/** Insert an image; provide a frame to avoid browser image decoding. */
export async function insertImageFromFile(
  controller: ImageImporter,
  part: string,
  file: File | Blob,
  options: { name?: string; frame?: Frame } = {}
) {
  const state = requireWritable(controller)
  if (
    !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)
  )
    throw new Error('请选择 PNG、JPEG、WebP 或 GIF 图片')
  if (file.size > 20 * 1024 * 1024) throw new Error('图片不能超过 20 MB')
  let frame = options.frame
  if (!frame) {
    const bitmap = await createImageBitmap(file)
    try {
      const width = Math.min(bitmap.width, state.scene.width * 0.6)
      frame = {
        x: 80,
        y: 80,
        width,
        height: (width * bitmap.height) / bitmap.width,
      }
    } finally {
      bitmap.close()
    }
  }
  const data = new Uint8Array(await file.arrayBuffer())
  if (controller.getState().revision !== state.revision)
    throw new Error('文档已变化，请重新选择要插入图片的页面')
  return controller.execute({
    type: 'object.add',
    part,
    object: {
      kind: 'image',
      name:
        options.name ??
        ('name' in file && typeof file.name === 'string'
          ? file.name
          : undefined),
      frame,
      data,
      mimeType: file.type,
    },
  })
}

/** Replace an image/audio/video resource using the controller's validation. */
export async function replaceObjectResource(
  controller: ImageImporter,
  ref: ObjectRef,
  file: File | Blob
) {
  const state = requireWritable(controller)
  const data = new Uint8Array(await file.arrayBuffer())
  if (controller.getState().revision !== state.revision)
    throw new Error('文档已变化，请重新选择要替换的资源')
  return controller.execute({
    type: 'resource.replace',
    ref,
    data,
    mimeType: file.type,
  })
}
