<script setup lang="ts">
import { PptEditor } from 'element-ai-vue-ppt'
import SpecialInspector from './special-inspector.vue'
import { initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'
</script>
<template>
  <PptEditor style="height: 580px" @ready="initializeDemo">
    <template #right><SpecialInspector /></template>
  </PptEditor>
</template>
