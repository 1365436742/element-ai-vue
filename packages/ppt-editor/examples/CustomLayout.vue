<script setup lang="ts">
import {
  PptEditorProvider,
  PptHeader,
  PptToolbar,
  PptSlideNavigator,
  PptCanvas,
  PptInspector,
  PptStatusbar,
  PptEditorAlerts,
} from 'element-ai-vue-ppt'
import { initializeDemo } from './example-data.js'
import 'element-ai-vue-ppt/style.css'
</script>

<template>
  <PptEditorProvider v-slot="ctx" style="height: 620px" @ready="initializeDemo">
    <!-- Top: replace/remove each component independently. -->
    <PptHeader>
      <template #actions="{ state }"
        ><span class="layout-version"
          >版本 {{ state.value.revision }}</span
        ></template
      >
    </PptHeader>
    <PptToolbar>
      <button
        class="ppt-tool"
        :disabled="!ctx.writable.value"
        @click="ctx.add('shape', 'rightArrow')"
      >
        插入箭头
      </button>
    </PptToolbar>
    <PptEditorAlerts />
    <div class="ppt-workbench">
      <!-- Left / center / right share the same controller and selection. -->
      <PptSlideNavigator>
        <template #footer
          ><small class="layout-note">支持双击画布内容编辑</small></template
        >
      </PptSlideNavigator>
      <PptCanvas>
        <template #overlay="{ page }"
          ><span class="canvas-badge">{{ page.value?.name }}</span></template
        >
      </PptCanvas>
      <PptInspector />
    </div>
    <PptStatusbar />
  </PptEditorProvider>
</template>
<style scoped>
.layout-version {
  white-space: nowrap;
}
.layout-note {
  padding: 12px;
}
.canvas-badge {
  position: absolute;
  top: 40px;
  right: 16px;
  pointer-events: none;
  color: #718170;
  font-size: 12px;
}
</style>
