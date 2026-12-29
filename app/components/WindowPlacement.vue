<script setup lang="ts">
import WindowDivider from '~/components/WindowDivider.vue'
import { usePlacement } from '~/composables/usePlacement'
import { apps } from '~/data/apps'
import { isMobileLayout } from '~/utils/mobile-layout'
import { showOptions, startMotion, stopMotion } from '~/utils/window-motion'

import type { AppId } from '~/data/apps'

const { windows, minimized, active, open, focusActive } = useDesktop()
const { members, offer, boxes, area, save, sideOf } = usePlacement()
const panel = ref<HTMLElement>()
const candidates = computed(() => windows.value.filter((id) => !sideOf(id)).reverse())

function measure() {
  // resize может прийти до того, как оболочка скроет разделитель.
  if (isMobileLayout()) {
    return
  }
  const desk = document.getElementById('windows')
  if (desk?.clientWidth && desk.clientHeight) {
    area.value = { width: desk.clientWidth, height: desk.clientHeight }
  }
}

function skip() {
  offer.value = null
  if (active.value) {
    void focusActive(active.value)
  }
}

function choose(id: AppId) {
  const side = offer.value
  if (!side) {
    return
  }
  if (!minimized.value.includes(id)) {
    startMotion(id, 'snap')
  }
  members.value[side] = id
  offer.value = null
  save(side)
  open(id)
}

function outside(event: Event) {
  if (panel.value && !event.composedPath().includes(panel.value)) {
    offer.value = null
  }
}

watch(panel, (element, _, cleanup) => {
  if (!element) {
    return
  }
  element.querySelector('button')?.focus()
  showOptions(element)
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside)
  cleanup(() => {
    stopMotion('picker')
    document.removeEventListener('pointerdown', outside, true)
    document.removeEventListener('focusin', outside)
  })
})

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
  if (panel.value?.contains(document.activeElement) && active.value) {
    void focusActive(active.value)
  }
  offer.value = null
})
</script>

<template>
  <div
    v-if="offer && candidates.length"
    ref="panel"
    role="group"
    class="picker"
    aria-label="Выберите второе окно"
    :style="{
      left: boxes[offer].x + 'px',
      width: boxes[offer].width + 'px',
      zIndex: windows.length + 1,
    }"
    @keydown.esc.stop="skip"
    @click="skip"
  >
    <h3>Выберите второе окно</h3>
    <div class="options">
      <button v-for="id in candidates" :key="id" @click.stop="choose(id)">
        <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
          <path :d="apps[id].path" />
        </svg>
        {{ apps[id].title }}
      </button>
    </div>
  </div>
  <WindowDivider v-if="members.left || members.right" />
</template>

<style scoped>
.picker {
  position: absolute;
  inset-block: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow: auto;
  overscroll-behavior: contain;
  pointer-events: auto;
  padding: clamp(10px, 3vh, 32px);
  text-align: center;
}

.picker h3 {
  margin: auto 0 0;
  font: bold 18px var(--mono);
  color: #fff;
  text-shadow: 0 1px 5px #000;
}

.picker button {
  color: var(--text);
  background: var(--card);
  border: 1px solid var(--frame);
  border-radius: 9px;
  box-shadow: 0 4px 14px #0004;
}

.picker button:focus-visible {
  outline-color: #8bf7dd;
  box-shadow: 0 0 0 2px #07140f;
}

.picker button:hover {
  border-color: var(--mint);
  filter: none;
}

.picker > * {
  flex: none;
}

.options {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  width: min(100%, 564px);
  gap: 12px;
  margin: 18px 0 auto;
}

.options button {
  flex: 1 1 132px;
  max-width: 156px;
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 18px 8px;
}

.options svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.options svg,
.options button:hover {
  color: var(--mint);
}
</style>
