<script setup lang="ts">
import { ref } from 'vue'
import { PptEditor, PptEditorOverlays } from 'element-ai-vue-ppt'
import type { PptEditorContext } from 'element-ai-vue-ppt'
import { initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'
const url = ref('')
const error = ref('')
const busy = ref(false)
async function open(ctx: PptEditorContext) {
  busy.value = true
  error.value = ''
  try {
    await ctx.open(url.value)
    ctx.modal.value = undefined
  } catch (e) {
    error.value = String(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <PptEditor style="height: 560px" @ready="initializeDemo">
    <template #overlays="ctx">
      <div v-if="ctx.modal.value === 'url'" class="url-backdrop">
        <form
          class="url-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="自定义链接导入"
          @submit.prevent="open(ctx)"
          @keydown.esc="!busy && (ctx.modal.value = undefined)"
        >
          <h3>从业务文件库打开</h3>
          <label
            >文件地址<input
              v-model="url"
              type="url"
              required
              placeholder="https://example.com/report.pptx"
          /></label>
          <p v-if="error" role="alert">{{ error }}</p>
          <button :disabled="busy" type="submit">
            {{ busy ? '加载中…' : '打开' }}
          </button>
          <button
            :disabled="busy"
            type="button"
            @click="ctx.modal.value = undefined"
          >
            取消
          </button>
        </form>
      </div>
      <!-- Keep stock table dialog/toasts when not replacing the URL dialog. -->
      <PptEditorOverlays v-else />
    </template>
  </PptEditor>
</template>
<style scoped>
.url-backdrop {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: grid;
  place-items: center;
  background: #172a2755;
}
.url-dialog {
  width: min(400px, 90%);
  padding: 24px;
  background: white;
  border-radius: 12px;
}
.url-dialog label,
.url-dialog input {
  display: block;
  width: 100%;
}
.url-dialog input {
  margin: 12px 0;
  padding: 8px;
  border: 1px solid #b9c8bb;
}
.url-dialog button {
  margin-right: 16px;
}
</style>
