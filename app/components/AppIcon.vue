<script setup lang="ts">
import { apps, type AppId } from '~/data/apps'
const props = defineProps<{ id: AppId; label?: boolean }>()
const app = apps[props.id]
const { open, windows } = useDesktop()
</script>
<template>
  <button
    :class="{ open: windows.includes(id) }"
    :data-open="id"
    :title="app.title"
    :aria-label="app.title"
    @click="open(id)"
  >
    <span class="icon" :style="{ '--i': app.color }"
      ><svg viewBox="0 0 24 24"><path :d="app.path" /></svg
    ></span>
    <template v-if="label">{{ app.title }}</template>
  </button>
</template>
