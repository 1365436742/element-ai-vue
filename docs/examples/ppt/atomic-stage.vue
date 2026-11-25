<script setup lang="ts">
import { onMounted } from 'vue'
import { PptCanvasObject, usePptEditor } from 'element-ai-vue-ppt'
const { page, scene, selected, scale, zoom, writable, commitText } =
  usePptEditor()
onMounted(() => {
  zoom.value = 0.3
})
function clearSelection() {
  selected.value = ''
  void commitText()
}
</script>
<template>
  <!-- A minimal custom stage. Use PptCanvas for built-in fit/pan/touch gestures. -->
  <main class="atomic-stage">
    <label
      >缩放
      <input v-model.number="zoom" type="range" min="0.1" max="0.6" step="0.05"
    /></label>
    <div
      v-if="page"
      :style="{
        width: `${scene.width * scale}px`,
        height: `${scene.height * scale}px`,
      }"
    >
      <div
        class="ppt-slide"
        :style="{
          width: `${scene.width}px`,
          height: `${scene.height}px`,
          background: page.background,
          transform: `scale(${scale})`,
        }"
        @pointerdown.self="clearSelection"
      >
        <PptCanvasObject
          v-for="object in page.objects"
          :key="`${object.part}-${object.id}`"
          :object="object"
        />
        <template v-if="writable">
          <PptCanvasObject
            v-for="group in page.groups?.filter((item) => item.id === selected)"
            :key="`group-${group.id}`"
            :object="group"
          />
        </template>
      </div>
    </div>
    <small
      >这里演示纯色背景与对象交互；完整背景、适应画布和手势使用
      PptCanvas。</small
    >
  </main>
</template>
<style scoped>
.atomic-stage {
  flex: 1;
  min-width: 0;
  overflow: auto;
  padding: 16px;
  background: #e8eee6;
}
.atomic-stage label {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.atomic-stage small {
  display: block;
  margin-top: 16px;
}
</style>
