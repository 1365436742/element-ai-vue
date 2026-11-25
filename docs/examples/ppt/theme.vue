<script setup lang="ts">
import { reactive } from 'vue'
import { PptEditor } from 'element-ai-vue-ppt'
import type { PptEditorOptions } from 'element-ai-vue-ppt'
import { initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'
const options = reactive<PptEditorOptions>({ theme: 'light' })
</script>
<template>
  <div>
    <label
      >界面主题
      <select v-model="options.theme">
        <option value="light">浅色</option>
        <option value="dark">深色</option>
      </select></label
    >
    <PptEditor
      class="brand-editor"
      :options="options"
      @ready="initializeDemo"
    />
  </div>
</template>
<style scoped>
.brand-editor {
  height: 580px;
  margin-top: 12px;
  --ppt-accent: #28745d;
  --ppt-accent-soft: #e1f2e9;
  --ppt-shadow: 0 12px 32px #153d2420;
}
</style>
