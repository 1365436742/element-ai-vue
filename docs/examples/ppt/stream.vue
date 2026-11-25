<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import { PptEditor } from 'element-ai-vue-ppt'
import type { GenerationEvent, PptEditorHandle } from 'element-ai-vue-ppt'
import 'element-ai-vue-ppt/style.css'
const editor = shallowRef<PptEditorHandle>()
const busy = ref(false)
const error = ref('')
let stopped = false
let timer: ReturnType<typeof setTimeout> | undefined
let resume: (() => void) | undefined
function pause() {
  return new Promise<void>((resolve) => {
    resume = resolve
    timer = setTimeout(resolve, 600)
  })
}
async function* events(): AsyncGenerator<GenerationEvent> {
  const sessionId = `demo-${Date.now()}`
  let seq = 0
  yield {
    type: 'generation.start',
    sessionId,
    seq: seq++,
    mode: 'replace',
    title: '流式生成示例',
  }
  for (const [index, text] of [
    '实时生成，逐步呈现',
    '生成时禁止编辑',
    '完成后可双击修改',
  ].entries()) {
    await pause()
    if (stopped) return
    yield {
      type: 'command',
      sessionId,
      seq: seq++,
      command: {
        type: 'object.add',
        part: 'ppt/slides/slide1.xml',
        object: {
          kind: 'text',
          text,
          frame: { x: 90, y: 100 + index * 160, width: 1000, height: 100 },
          style: { fontSize: index === 0 ? 56 : 36, color: '#234B3B' },
        },
      },
    }
  }
  yield { type: 'generation.complete', sessionId, seq }
}
async function start() {
  if (!editor.value) return
  busy.value = true
  error.value = ''
  stopped = false
  try {
    await editor.value.open({ type: 'events', events: events() })
  } catch (e) {
    if (!stopped) error.value = String(e)
  } finally {
    busy.value = false
  }
}
onBeforeUnmount(() => {
  stopped = true
  clearTimeout(timer)
  resume?.()
})
</script>
<template>
  <div>
    <button :disabled="busy || !editor" @click="start">
      {{ busy ? '生成中…' : '体验流式生成' }}
    </button>
    <p v-if="error" role="alert">{{ error }}</p>
    <PptEditor
      style="height: 560px; margin-top: 12px"
      @ready="editor = $event"
    />
  </div>
</template>
