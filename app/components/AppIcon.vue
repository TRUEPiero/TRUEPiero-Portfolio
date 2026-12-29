<script setup lang="ts">
import { apps } from '~/data/apps'

import type { AppId } from '~/data/apps'

const props = defineProps<{ id: AppId; label?: boolean }>()

const { open, windows } = useDesktop()
const app = computed(() => apps[props.id])

function launch(event: MouseEvent) {
  if (event.currentTarget instanceof HTMLElement) {
    open(props.id, event.currentTarget)
  }
}
</script>

<template>
  <button
    :class="{ open: windows.includes(id) }"
    :data-open="id"
    :title="label || !windows.includes(id) ? app.title : undefined"
    :aria-label="app.title"
    @click="launch"
  >
    <span class="icon" aria-hidden="true">
      <svg viewBox="0 0 24 24"><path :d="app.path" /></svg>
    </span>
    <template v-if="label">{{ app.title }}</template>
  </button>
</template>
