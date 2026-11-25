import type {
  GenerationEvent,
  ObjectRef,
  PptEditorHandle,
} from 'element-ai-vue-ppt'
import {
  importPresentation,
  importPresentationFromFile,
  importPresentationFromUrl,
  importPresentationFromStream,
  importPresentationFromEvents,
  importSlides,
  insertImageFromFile,
  replaceObjectResource,
} from 'element-ai-vue-ppt/import'
import { readGenerationStream } from 'element-ai-vue-ppt/stream'
import { OfficeDocument } from 'element-ai-vue-ppt/core'

// Standalone methods do not depend on a mounted Vue editor.
export function createImportActions(controller: PptEditorHandle) {
  return {
    newDocument: () =>
      importPresentation(controller, { type: 'new', title: '新文稿' }),
    file: (file: File | Blob | ArrayBuffer) =>
      importPresentationFromFile(controller, file),
    url: (url: string, request?: RequestInit) =>
      importPresentationFromUrl(controller, url, request),
    async binaryStream(url: string) {
      const response = await fetch(url)
      if (!response.ok || !response.body) throw new Error('下载失败')
      // A ZIP/PPTX byte stream is parsed after download, not rendered per chunk.
      await importPresentationFromStream(
        controller,
        response.body,
        'download.pptx'
      )
    },
    events: (events: AsyncIterable<GenerationEvent>) =>
      importPresentationFromEvents(controller, events, 'replace'),
    async ndjson(url: string, signal?: AbortSignal) {
      const response = await fetch(url, { method: 'POST', signal })
      if (!response.ok || !response.body) throw new Error('生成请求失败')
      await importPresentationFromEvents(
        controller,
        readGenerationStream(response.body, 'ndjson', { signal }),
        'replace'
      )
      // For SSE use readGenerationStream(response.body, 'sse', { signal }).
    },
    async firstSlide(file: File) {
      const data = new Uint8Array(await file.arrayBuffer())
      // slideParts belong to the SOURCE presentation, not the target.
      const source = OfficeDocument.load(data).getScene().slides[0]
      if (!source) throw new Error('源文件没有幻灯片')
      return importSlides(controller, data, [source.part])
    },
    image(file: File) {
      const page = controller.getState().scene.slides[0]
      if (!page) throw new Error('请先创建一页')
      return insertImageFromFile(controller, page.part, file, {
        frame: { x: 80, y: 180, width: 400, height: 260 },
      })
    },
    replace: (object: ObjectRef, file: File) =>
      replaceObjectResource(controller, object, file),
  }
}
