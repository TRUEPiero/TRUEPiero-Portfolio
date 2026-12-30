<script setup lang="ts">
import type { Screenshot } from '~/data/project-media'

const props = defineProps<{ name: string; shots: readonly Screenshot[] }>()
const index = ref(0)
const current = computed(() => props.shots[index.value])
const dialog = ref<HTMLDialogElement>()
const opener = ref<HTMLButtonElement>()
const viewport = ref<HTMLElement>()
const zoomed = ref(false)
const panHint = 'Shift + стрелки — перемещение'

async function toggleZoom() {
  zoomed.value = !zoomed.value
  await nextTick()
  const area = viewport.value
  if (area && zoomed.value) {
    area.scrollLeft = (area.scrollWidth - area.clientWidth) / 2
    area.scrollTop = (area.scrollHeight - area.clientHeight) / 2
  }
}

function pan(event: KeyboardEvent) {
  const area = viewport.value
  if (!zoomed.value || !area || !event.key.startsWith('Arrow')) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  const step = 80
  const delta = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -step : step
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    area.scrollLeft += delta
  } else {
    area.scrollTop += delta
  }
}

function onClose() {
  zoomed.value = false
  opener.value?.focus({ preventScroll: true })
}

function move(step: number) {
  zoomed.value = false
  const count = props.shots.length
  index.value = (index.value + step + count) % count
}
</script>

<template>
  <div v-if="current" class="gallery" role="group" :aria-label="'Снимки ' + name">
    <button
      ref="opener"
      class="enlarge"
      aria-haspopup="dialog"
      :aria-label="'Увеличить снимок — ' + current.caption"
      @click="dialog?.showModal()"
    >
      <img :src="current.src" :alt="'Интерфейс ' + name + ' — ' + current.caption" />
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" />
      </svg>
    </button>
    <div class="thumbnails">
      <button
        v-for="(shot, position) in shots"
        :key="shot.src"
        :aria-pressed="index === position"
        @click="index = position"
      >
        <img :src="shot.src" alt="" />
        {{ shot.caption }}
      </button>
    </div>

    <dialog
      ref="dialog"
      class="viewer"
      :aria-label="'Галерея — ' + name"
      @keydown.stop
      @keydown.left.prevent="move(-1)"
      @keydown.right.prevent="move(1)"
      @close="onClose"
    >
      <div class="toolbar">
        <b>{{ name }}</b>
        <button autofocus aria-label="Закрыть галерею" @click="dialog?.close()">×</button>
      </div>
      <button
        class="zoom"
        :class="{ zoomed }"
        :aria-label="zoomed ? 'Уместить снимок целиком' : 'Приблизить снимок'"
        :aria-description="zoomed ? panHint : undefined"
        @keydown.shift="pan"
        @click="toggleZoom"
      >
        <span ref="viewport" class="pan" tabindex="-1">
          <img :src="current.src" :alt="current.caption" draggable="false" />
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6M6 10h8" />
          <path v-if="!zoomed" d="M10 6v8" />
        </svg>
        <span v-if="zoomed" class="pan-hint" aria-hidden="true">{{ panHint }}</span>
      </button>
      <div class="toolbar">
        <button aria-label="Предыдущий снимок" @click="move(-1)">←</button>
        <div aria-live="polite">
          <small>{{ index + 1 }} / {{ shots.length }}</small>
          {{ current.caption }}
        </div>
        <button aria-label="Следующий снимок" @click="move(1)">→</button>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.gallery {
  min-width: 0;
  container-type: inline-size;
}

.enlarge {
  display: block;
  width: 100%;
  position: relative;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 8px;
  overflow: hidden;
  cursor: zoom-in;
}

.enlarge:hover {
  filter: none;
  border-color: var(--mint);
}

.enlarge img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: contain;
}

.enlarge svg,
.zoom svg {
  position: absolute;
  bottom: 10px;
  right: 10px;
  width: 34px;
  padding: 6px;
  border-radius: 6px;
  background: #101214e6;
  stroke: white;
  stroke-width: 2;
  fill: none;
}

.thumbnails {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}

.thumbnails button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 6px;
  font-size: 13px;
  line-height: 1.3;
  text-align: left;
  border: 1px solid var(--line);
  border-radius: 6px;
}

.thumbnails img {
  width: 34%;
  max-width: 80px;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  border-radius: 3px;
}

.thumbnails [aria-pressed='true'] {
  border-color: var(--mint);
  color: var(--mint);
}

@container (max-width: 390px) {
  .thumbnails button {
    flex-direction: column;
    text-align: center;
  }
  .thumbnails img {
    width: 100%;
  }
}

.viewer[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 10px;
  inset: 0;
  width: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: max(8px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right))
    max(8px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  border: none;
  border-radius: 0;
  overscroll-behavior: contain;
  background: var(--bg);
}

.zoom {
  position: relative;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 0;
  margin: 0;
  cursor: zoom-in;
}

.zoom:hover {
  filter: none;
  box-shadow: none;
}

.pan,
.pan img {
  display: block;
  width: 100%;
  height: 100%;
}

.pan {
  overflow: auto;
  overscroll-behavior: contain;
}

.pan img {
  object-fit: contain;
}

.zoomed {
  cursor: zoom-out;
}

.pan-hint {
  display: none;
  position: absolute;
  top: 10px;
  left: 10px;
  max-width: calc(100% - 20px);
  padding: 6px 10px;
  border-radius: 6px;
  background: #101214ed;
  color: white;
  font: 600 13px/1.4 system-ui;
  pointer-events: none;
}

.zoom:focus-visible .pan-hint {
  display: block;
}

.zoomed img {
  width: auto;
  height: auto;
  min-width: 150%;
  min-height: 125%;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  text-align: center;
}

.toolbar small {
  margin-right: 8px;
  white-space: nowrap;
}

.toolbar button {
  flex: 0 0 44px;
  height: 44px;
  width: auto;
  margin: 0;
  padding: 0;
  font: 24px/1 var(--mono);
  text-align: center;
  background: var(--card);
  border: 1px solid var(--line);
}

@media print {
  .gallery {
    display: none;
  }
}
</style>
