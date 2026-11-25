<script setup lang="ts">
import {
  PptTableInspector,
  PptAssetInspector,
  PptObjectProperties,
  PptPageProperties,
  usePptEditor,
} from 'element-ai-vue-ppt'
import type { Command } from 'element-ai-vue-ppt'
const ctx = usePptEditor()
const { object, writable, inlineEdit, state, setCell, replaceAsset } = ctx
async function execute(command: Command) {
  if (!writable.value || inlineEdit.value) throw new Error('请先结束当前编辑')
  await ctx.commitText()
  return ctx.editor.execute(command) // Prop-based inspectors display rejected promises.
}
async function commit(
  row: number,
  column: number,
  value: string,
  original: string,
  revision?: number
) {
  if (!object.value || !writable.value) throw new Error('当前对象不可编辑')
  await setCell(object.value, row, column, value, original, revision)
}
async function structure(
  axis: 'row' | 'column',
  action: 'insert' | 'delete',
  index: number
) {
  if (!object.value) throw new Error('请先选择表格')
  await execute({
    type: 'table.structure',
    ref: object.value,
    axis,
    action,
    index,
  })
}
</script>
<template>
  <aside class="ppt-inspector" :class="{ open: ctx.panel.value }">
    <div class="ppt-inspector-body">
      <PptTableInspector
        v-if="object?.kind === 'table'"
        :key="object.id"
        :object="object"
        :editable="writable && !inlineEdit"
        :content-editing="false"
        :revision="state.revision"
        :commit="commit"
        :structure="structure"
      />
      <PptAssetInspector
        v-else-if="object && ['image', 'media'].includes(object.kind)"
        :key="object.id"
        :object="object"
        :editable="writable && !inlineEdit"
        :execute="execute"
        :replace="(file) => replaceAsset(object!, file)"
      />
      <PptObjectProperties v-else-if="object" />
      <PptPageProperties v-else />
    </div>
  </aside>
</template>
