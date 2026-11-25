<script setup lang="ts">
import { computed, ref } from 'vue'
import { PptSlideThumbnail, PptObjectView } from 'element-ai-vue-ppt'
import { createDemoDocument } from './example-data'
import 'element-ai-vue-ppt/style.css'

// Pure display atoms: no Provider, editing state, controller or event listeners.
const scene = createDemoDocument().getScene()
const index = ref(0)
const page = computed(() => scene.slides[index.value]!)
const object = scene.slides[0]!.objects.find(
  (item) => item.kind === 'text' && item.geometry === 'roundRect'
)!
</script>
<template>
  <section class="display-only">
    <nav>
      <button :disabled="index === 0" @click="index--">上一页</button>
      <span>{{ index + 1 }} / {{ scene.slides.length }}</span>
      <button :disabled="index === scene.slides.length - 1" @click="index++">
        下一页
      </button>
    </nav>
    <PptSlideThumbnail
      :page="page"
      :canvas-width="scene.width"
      :canvas-height="scene.height"
      :width="280"
    />
    <p>只展示一个对象：</p>
    <!-- ObjectView draws local content; its caller supplies the frame. -->
    <div style="width: 252px; height: 84px">
      <div
        :style="{
          position: 'relative',
          width: `${object.width}px`,
          height: `${object.height}px`,
          transform: 'scale(.7)',
          transformOrigin: '0 0',
        }"
      >
        <PptObjectView :object="object" />
      </div>
    </div>
  </section>
</template>
<style scoped>
.display-only {
  display: grid;
  justify-items: start;
  gap: 14px;
  padding: 16px;
}
.display-only nav {
  display: flex;
  gap: 14px;
}
</style>
