<script setup lang="ts">
import { ElAPpt } from 'element-ai-vue'
import {
  PptSlideThumbnail,
  PptCanvas,
  PptObjectProperties,
  PptPageProperties,
} from 'element-ai-vue-ppt'
import { initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'
</script>

<template>
  <ElAPpt class="slot-editor" style="height: 620px" @ready="initializeDemo">
    <!-- header extends the stock header; top replaces the whole header. -->
    <template #header="{ state }"
      ><small>{{ state.scene.slides.length }} 页</small></template
    >
    <template #tools="{ writable, page, run }">
      <button
        :disabled="!writable.value || !page.value"
        @click="
          run({
            type: 'page.background',
            part: page.value!.part,
            color: '#F0F4EB',
          })
        "
      >
        品牌底色
      </button>
    </template>
    <template #left="{ pages, page, scene, choose }">
      <aside class="custom-pages" aria-label="自定义导航">
        <button
          v-for="(slide, index) in pages.value"
          :key="slide.part"
          :aria-current="page.value?.part === slide.part ? 'page' : undefined"
          @click="choose(slide)"
        >
          <PptSlideThumbnail
            :page="slide"
            :canvas-width="scene.value.width"
            :canvas-height="scene.value.height"
            :width="112"
          />
          <span>{{ Number(index) + 1 }} · {{ slide.name }}</span>
        </button>
      </aside>
    </template>
    <template #center>
      <PptCanvas
        ><template #overlay
          ><span class="watermark">内部草稿</span></template
        ></PptCanvas
      >
    </template>
    <template #right="{ object }">
      <aside class="custom-properties" aria-label="自定义属性">
        <h4>{{ object.value ? '精细调整' : '页面设置' }}</h4>
        <PptObjectProperties v-if="object.value" />
        <PptPageProperties v-else />
      </aside>
    </template>
    <template #statusbar="{ page, state }">
      <footer class="custom-status">
        {{ page.value?.name }} · {{ state.value.phase }}
      </footer>
    </template>
  </ElAPpt>
</template>
<style scoped>
.custom-pages {
  flex: 0 0 140px;
  padding: 12px;
  overflow-y: auto;
  overflow-x: hidden;
}
.custom-pages button {
  display: grid;
  gap: 8px;
  width: 100%;
  margin-bottom: 16px;
  text-align: left;
}
.custom-pages [aria-current='page'] {
  color: #bd612d;
}
.custom-pages span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.custom-properties {
  flex: 0 0 220px;
  min-width: 0;
  overflow: auto;
  border-left: 1px solid #e0e6de;
}
.custom-properties h4,
.custom-status {
  padding: 12px;
  margin: 0;
}
.custom-status {
  border-top: 1px solid #e0e6de;
}
.watermark {
  position: absolute;
  right: 18px;
  bottom: 44px;
  pointer-events: none;
  opacity: 0.5;
}
.slot-editor.is-presenting .custom-pages,
.slot-editor.is-presenting .custom-properties,
.slot-editor.is-presenting .custom-status {
  display: none;
}
@media (max-width: 760px) {
  .custom-properties {
    display: none;
  }
  .custom-pages {
    flex-basis: 140px;
  }
}
</style>
