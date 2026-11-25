import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupedDocument } from './fixtures/group-document.js'
import { readFileSync } from 'node:fs'
import { OfficeDocument } from '../src/core/index.js'
const part = 'ppt/slides/slide1.xml'
test('nested groups preserve membership and move/resize as one OOXML object', () => {
  const doc = groupedDocument()
  const page = doc.getScene().slides[0]!
  assert.deepEqual(
    page.groups?.map((g) => g.id),
    ['40', '41']
  )
  const leaf = page.objects[0]!
  assert.deepEqual(leaf.groupIds, ['40', '41'])
  assert.deepEqual(page.groups![0]!.childIds, ['41'])
  assert.deepEqual(page.groups![1]!.childIds, [leaf.id])
  doc.execute({
    type: 'object.update',
    ref: { part, id: '40' },
    patch: { x: 30, y: 40, width: 400, height: 200 },
  })
  const output = OfficeDocument.load(doc.export()).getScene().slides[0]!
  assert.deepEqual(
    [
      output.objects[0]!.x,
      output.objects[0]!.y,
      output.objects[0]!.width,
      output.objects[0]!.height,
    ],
    [50, 80, 200, 100]
  )
  assert.deepEqual(output.groups![1]!.groupIds, ['40'])
  doc.execute({ type: 'object.delete', ref: { part, id: '40' } })
  assert.equal(doc.getScene().slides[0]!.objects.length, 0)
  assert.equal(doc.getScene().slides[0]!.groups?.length, 0)
})
test(
  'real sample preserves four outer groups and their nested groups',
  { skip: !process.env.PPT_SAMPLE_PATH },
  () => {
    const doc = OfficeDocument.load(
      new Uint8Array(readFileSync(process.env.PPT_SAMPLE_PATH!))
    )
    const page = doc.getScene().slides[9]!
    assert.deepEqual(
      page.groups?.filter((g) => !g.groupIds?.length).map((g) => g.id),
      ['37', '47', '48', '52']
    )
    assert.deepEqual(page.objects.find((o) => o.id === '59')!.groupIds, [
      '52',
      '53',
    ])
    assert.deepEqual(page.groups!.find((g) => g.id === '47')!.childIds, [
      '38',
      '42',
      '46',
    ])
    const before = page.objects.find((o) => o.id === '59')!
    const group = page.groups!.find((g) => g.id === '52')!
    doc.execute({
      type: 'object.update',
      ref: group,
      patch: { x: group.x + 20, y: group.y + 10 },
    })
    const after = OfficeDocument.load(doc.export())
      .getScene()
      .slides[9]!.objects.find((o) => o.id === '59')!
    assert.ok(Math.abs(after.x - before.x - 20) < 0.001)
    assert.ok(Math.abs(after.y - before.y - 10) < 0.001)
  }
)
