<script setup lang="ts">
import { usePptEditor } from 'element-ai-vue-ppt'
// This component must be rendered beneath a Provider or PptEditor.
const { writable, page, run, open, insertImage, fail } = usePptEditor()
async function addTitle() {
  if (!page.value || !writable.value) return
  await run({
    type: 'object.add',
    part: page.value.part,
    object: {
      kind: 'text',
      text: '业务标题',
      frame: { x: 80, y: 80, width: 800, height: 90 },
      style: { fontSize: 48, color: '#234B3B', bold: true },
    },
  })
}
async function imageChanged(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  try {
    if (file) await insertImage(file)
  } catch (error) {
    fail(error)
  }
  input.value = ''
}
</script>
<template>
  <div class="business-tools">
    <!-- Top-level refs are automatically unwrapped in templates. -->
    <button :disabled="!writable" @click="addTitle">业务标题</button>
    <label
      >插入图片<input
        :disabled="!writable"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        @change="imageChanged"
    /></label>
    <button
      :disabled="!writable"
      @click="open({ type: 'new', title: '新项目' }).catch(fail)"
    >
      新建项目
    </button>
  </div>
</template>
<style scoped>
.business-tools {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
.business-tools input {
  max-width: 180px;
}
</style>
