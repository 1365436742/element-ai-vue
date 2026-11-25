<script setup lang="ts">
import {
  PptEditorProvider,
  PptHeader,
  PptToolbar,
  PptSlideItem,
  PptCanvas,
  PptObjectProperties,
  PptPageProperties,
  PptStatusbar,
  PptEditorAlerts,
} from 'element-ai-vue-ppt'
import { initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'
</script>
<template>
  <PptEditorProvider v-slot="ctx" style="height: 600px" @ready="initializeDemo">
    <PptHeader />
    <PptToolbar />
    <PptEditorAlerts />
    <div class="ppt-workbench">
      <!-- Reuse item behavior, but supply your own navigation container. -->
      <aside class="ppt-sidebar" :class="{ open: ctx.pagesOpen.value }">
        <div class="ppt-sidebar-heading">我的页面</div>
        <div class="ppt-slide-list">
          <PptSlideItem
            v-for="(slide, index) in ctx.pages.value"
            :key="slide.part"
            :slide="slide"
            :index="index"
          />
        </div>
      </aside>
      <PptCanvas />
      <!-- These two atoms can be placed in your own drawer or tab panel. -->
      <aside class="ppt-inspector" :class="{ open: ctx.panel.value }">
        <PptObjectProperties v-if="ctx.object.value" />
        <PptPageProperties v-else />
      </aside>
    </div>
    <PptStatusbar />
  </PptEditorProvider>
</template>
