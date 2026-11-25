import { OfficeDocument } from 'element-ai-vue-ppt/core'
import type { PptEditorHandle } from 'element-ai-vue-ppt'

/** All demos use a generated document; no private test file is bundled. */
export function createDemoDocument() {
  const document = OfficeDocument.create('可自由组合的演示文稿')
  const part = document.getScene().slides[0]!.part
  document.execute({ type: 'page.background', part, color: '#FAF8F1' })
  document.execute({
    type: 'object.add',
    part,
    object: {
      kind: 'text',
      text: '从一个想法开始。',
      frame: { x: 90, y: 90, width: 1050, height: 100 },
      style: { fontSize: 56, color: '#234B3B', bold: true },
    },
  })
  document.execute({
    type: 'object.add',
    part,
    object: {
      kind: 'shape',
      geometry: 'roundRect',
      text: '双击这里编辑',
      frame: { x: 90, y: 230, width: 360, height: 120 },
      fill: '#234B3B',
      style: { fontSize: 28, color: '#FFFFFF' },
    },
  })
  document.execute({
    type: 'table.add',
    part,
    frame: { x: 90, y: 420, width: 1000, height: 180 },
    cells: [
      ['任务', '进度'],
      ['设计', '完成'],
      ['实现', '进行中'],
    ],
  })
  document.execute({ type: 'slide.add', name: '下一页' })
  return document
}
export function createDemoBytes(): ArrayBuffer {
  return new Uint8Array(createDemoDocument().export()).buffer
}
export async function initializeDemo(editor: PptEditorHandle) {
  await editor.open(createDemoBytes())
}
