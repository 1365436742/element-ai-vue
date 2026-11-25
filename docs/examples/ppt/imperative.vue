<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { createPptEditor } from 'element-ai-vue-ppt'
import type { PptEditorHandle } from 'element-ai-vue-ppt'
import { createDemoBytes } from './example-data'
import 'element-ai-vue-ppt/style.css'
const host = ref<HTMLElement>()
let editor: PptEditorHandle | undefined
onMounted(() => {
  editor = createPptEditor(host.value!, {
    source: createDemoBytes(),
    editable: true,
  })
})
onBeforeUnmount(() => editor?.destroy())
</script>
<template><div ref="host" class="mount-target" /></template>
<style scoped>
.mount-target :deep(.ppt-editor) {
  height: 580px;
}
</style>
