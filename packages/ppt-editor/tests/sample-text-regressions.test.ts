import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { DOMParser } from '@xmldom/xmldom'
import type { VNode } from 'vue'
import { OfficeDocument } from '../src/core/index.js'
import { readRichText } from '../src/drawing/text.js'
import { richTextContent } from '../src/ui/text.js'

const ns = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const textBody = (properties = '', runs = '<a:r><a:t>Text</a:t></a:r>') =>
  readRichText(
    new DOMParser().parseFromString(
      `<a:txBody xmlns:a="${ns}"><a:bodyPr ${properties}/><a:p>${runs}</a:p></a:txBody>`,
      'text/xml'
    ).documentElement,
    ns,
    {
      baseStyle: () => ({ fontSize: 24 }),
      readStyle: () => ({}),
      font: (name) => name,
      color: () => undefined,
    }
  )

test('shape fontRef supplies white text while direct paragraph and run fills win', () => {
  const parts = unzipSync(OfficeDocument.create().export())
  const part = 'ppt/slides/slide1.xml'
  const shape = `<p:sp><p:nvSpPr><p:cNvPr id="9" name="White label"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:prstGeom prst="rect"/><a:solidFill><a:srgbClr val="4472C4"/></a:solidFill></p:spPr><p:style><a:fontRef idx="minor"><a:schemeClr val="lt1"/></a:fontRef></p:style><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>White</a:t></a:r><a:r><a:rPr><a:solidFill><a:srgbClr val="123456"/></a:solidFill></a:rPr><a:t>Direct</a:t></a:r></a:p><a:p><a:pPr><a:defRPr><a:solidFill><a:srgbClr val="654321"/></a:solidFill></a:defRPr></a:pPr><a:r><a:t>Paragraph</a:t></a:r></a:p></p:txBody></p:sp>`
  parts[part] = strToU8(
    strFromU8(parts[part]!).replace('</p:spTree>', shape + '</p:spTree>')
  )
  const paragraphs = OfficeDocument.load(zipSync(parts))
    .getScene()
    .slides[0]!.objects.find((o) => o.id === '9')!.richText!.paragraphs
  assert.equal(paragraphs[0]!.runs[0]!.style.color, '#FFFFFF')
  assert.equal(paragraphs[0]!.runs[1]!.style.color, '#123456')
  assert.equal(paragraphs[1]!.runs[0]!.style.color, '#654321')
})

test('omitted body overflow allows text beyond its box and explicit clipping stays per axis', () => {
  const defaultRoot = richTextContent(textBody())
  assert.equal(defaultRoot.props!.style.overflowX, 'visible')
  assert.equal(defaultRoot.props!.style.overflowY, 'visible')
  const horizontal = richTextContent(textBody('horzOverflow="clip"'))
  assert.equal(horizontal.props!.style.overflowX, 'clip')
  assert.equal(horizontal.props!.style.overflowY, 'visible')
  const vertical = richTextContent(textBody('vertOverflow="clip"'))
  assert.equal(vertical.props!.style.overflowX, 'visible')
  assert.equal(vertical.props!.style.overflowY, 'clip')
})

test('smaller explicit runs determine the paragraph line box instead of its inherited size', () => {
  const root = richTextContent(
    textBody('', '<a:r><a:rPr sz="1200"/><a:t>事实上事</a:t></a:r>')
  )
  const paragraph = (root.children as VNode[])[0]!
  assert.equal(paragraph.props!.style.fontSize, '16px')
})

test(
  'private sample preserves shape label colors and permits bottom paragraph overflow',
  { skip: !process.env.PPT_SAMPLE_PATH },
  () => {
    const scene = OfficeDocument.load(
      readFileSync(process.env.PPT_SAMPLE_PATH!)
    ).getScene()
    const shapes = scene.slides[1]!.objects
    for (const id of [
      '4',
      '5',
      '6',
      '7',
      '8',
      '10',
      '11',
      '2',
      '18',
      '21',
      '22',
      '24',
      '25',
      '26',
    ])
      assert.equal(
        shapes.find((o) => o.id === id)!.richText!.paragraphs[0]!.runs[0]!.style
          .color,
        '#FFFFFF',
        `shape ${id}`
      )
    assert.equal(
      shapes.find((o) => o.id === '12')!.richText!.paragraphs[0]!.runs[0]!.style
        .color,
      '#000000'
    )
    const bottom = scene.slides[5]!.objects.find((o) => o.id === '22')!
    assert.equal(bottom.richText!.paragraphs[2]!.runs[0]!.text, '事实上事')
    const root = richTextContent(bottom.richText!)
    assert.equal(root.props!.style.overflowY, 'visible')
    assert.equal((root.children as VNode[])[2]!.props!.style.fontSize, '16px')
  }
)
