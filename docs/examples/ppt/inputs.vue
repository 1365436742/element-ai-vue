<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { ElAPpt } from 'element-ai-vue'
import type { PptEditorHandle } from 'element-ai-vue-ppt'
import { createDemoBytes, initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'

const editor = shallowRef<PptEditorHandle>()
const url = ref('')
const editable = ref(true)
const error = ref('')
async function ready(handle: PptEditorHandle) {
  editor.value = handle
  await initializeDemo(handle)
}
async function openFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) await attempt(() => editor.value!.open(file))
  input.value = ''
}
async function attempt(action: () => Promise<unknown>) {
  error.value = ''
  try {
    await action()
  } catch (e) {
    error.value = String(e)
  }
}
async function save() {
  const blob = await editor.value!.exportFile()
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = '我的演示文稿.pptx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
</script>

<template>
  <div>
    <div class="input-actions">
      <input
        type="file"
        accept=".pptx,.ppt"
        aria-label="选择演示文件"
        @change="openFile"
      />
      <input
        v-model="url"
        placeholder="https://example.com/demo.pptx"
        aria-label="演示文件链接"
      />
      <button
        :disabled="!url || !editor"
        @click="attempt(() => editor!.open(url))"
      >
        打开链接
      </button>
      <button
        :disabled="!editor"
        @click="attempt(() => editor!.open(createDemoBytes()))"
      >
        加载 ArrayBuffer
      </button>
      <button :disabled="!editor" @click="attempt(save)">
        保存 Blob 为 PPTX
      </button>
      <label><input v-model="editable" type="checkbox" />允许编辑</label>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <ElAPpt
      :editable="editable"
      style="height: 620px"
      @ready="ready"
      @error="error = String($event)"
    />
  </div>
</template>
<style scoped>
.input-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.input-actions input[type='file'] {
  max-width: 220px;
}
</style>
