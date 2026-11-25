import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { OfficeDocument } from '../../src/core/index.js'
const part = 'ppt/slides/slide1.xml'
export function groupedDocument() {
  const doc = OfficeDocument.create()
  doc.execute({
    type: 'object.add',
    part,
    object: {
      kind: 'text',
      text: 'Inside',
      frame: { x: 10, y: 20, width: 100, height: 50 },
    },
  })
  const files = unzipSync(doc.export())
  let xml = strFromU8(files[part]!)
  const shape = xml.match(/<p:sp>.*?<\/p:sp>/)![0]!
  const group = (id: string, child: string) =>
    `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="${id}" name="Group ${id}"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1905000" cy="952500"/><a:chOff x="0" y="0"/><a:chExt cx="1905000" cy="952500"/></a:xfrm></p:grpSpPr>${child}</p:grpSp>`
  xml = xml.replace(shape, group('40', group('41', shape)))
  files[part] = strToU8(xml)
  return OfficeDocument.load(zipSync(files))
}
