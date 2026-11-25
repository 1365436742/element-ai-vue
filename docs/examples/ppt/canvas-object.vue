<script setup lang="ts">
import { PptEditor } from 'element-ai-vue-ppt'
import AtomicStage from './atomic-stage.vue'
import { initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'
</script>
<template>
  <PptEditor style="height: 580px" @ready="initializeDemo">
    <template #top
      ><!-- This minimal stage has no presentation-mode controls. --></template
    >
    <template #left />
    <template #center><AtomicStage /></template>
    <template #statusbar />
  </PptEditor>
</template>
