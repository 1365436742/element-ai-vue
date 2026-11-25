<script setup lang="ts">
import { PptEditor } from 'element-ai-vue-ppt'
import HookTools from './hook-tools.vue'
import { initializeDemo } from './example-data'
import 'element-ai-vue-ppt/style.css'
</script>
<template>
  <PptEditor style="height: 580px" @ready="initializeDemo">
    <template #toolbar
      ><div class="ppt-toolbar"><HookTools /></div
    ></template>
    <template #right><!-- Omit the property panel. --></template>
  </PptEditor>
</template>
