<script setup lang="ts">
import { apps } from '~/data/apps'

import type { AppId } from '~/data/apps'

const { windows, active, minimized, open, focusActive } = useDesktop()
const recent = computed(() => windows.value.slice().reverse())
const handle = ref<HTMLButtonElement>()
const list = ref<HTMLElement>()
const expanded = ref(false)
const swipeDistance = 32
let start: { x: number; y: number } | undefined
let swiped = false

async function show() {
  expanded.value = true
  await nextTick()
  const target = list.value?.querySelector('button') ?? list.value
  target?.focus()
}

function dismiss() {
  if (!expanded.value) {
    return
  }
  expanded.value = false
  handle.value?.focus({ preventScroll: true })
}

defineExpose({ dismiss })

function toggle(event: MouseEvent) {
  // После захвата указателя браузер может отправить click даже в конце свайпа.
  if (swiped && event.detail) {
    return
  }
  if (expanded.value) {
    dismiss()
  } else {
    void show()
  }
}

function select(id: AppId) {
  expanded.value = false
  open(id)
}

function outside(event: Event) {
  if (!(event.target instanceof Node) || list.value?.contains(event.target)) {
    return
  }
  if (handle.value?.contains(event.target)) {
    return
  }
  const focused = document.activeElement
  if (event.type === 'click' && (focused === document.body || list.value?.contains(focused))) {
    dismiss()
    return
  }
  expanded.value = false
}

watch(expanded, (visible, _, onCleanup) => {
  if (!visible) {
    return
  }
  document.addEventListener('focusin', outside)
  document.addEventListener('click', outside, true)
  onCleanup(() => {
    document.removeEventListener('focusin', outside)
    document.removeEventListener('click', outside, true)
  })
})

onBeforeUnmount(() => {
  if (list.value?.contains(document.activeElement) || document.activeElement === handle.value) {
    void focusActive('home')
  }
})

function begin(event: PointerEvent) {
  if (event.isPrimary && event.button === 0) {
    swiped = false
    handle.value?.setPointerCapture(event.pointerId)
    start = { x: event.clientX, y: event.clientY }
  }
}

function finish(event: PointerEvent) {
  if (!start || !event.isPrimary) {
    return
  }
  const up = start.y - event.clientY
  const sideways = Math.abs(start.x - event.clientX)
  start = undefined
  if (up >= swipeDistance && up > sideways) {
    swiped = true
    void show()
  }
}
</script>

<template>
  <div class="switcher" @keydown.esc.stop="dismiss">
    <button
      ref="handle"
      class="handle"
      aria-label="Открытые окна"
      aria-haspopup="dialog"
      :aria-expanded="expanded"
      @click="toggle"
      @pointerdown="begin"
      @pointerup="finish"
      @pointercancel="start = undefined"
    >
      <span aria-hidden="true" />
      Окна · {{ recent.length }}
    </button>
    <div
      v-if="expanded"
      ref="list"
      class="list"
      role="dialog"
      aria-label="Открытые окна"
      tabindex="-1"
    >
      <strong>Открытые окна</strong>
      <p v-if="!recent.length">Нет открытых окон</p>
      <button v-for="id in recent" :key="id" :aria-current="id === active" @click="select(id)">
        <span class="icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path :d="apps[id].path" /></svg>
        </span>
        {{ apps[id].title }}
        <small v-if="minimized.includes(id)">Свёрнуто</small>
      </button>
    </div>
  </div>
</template>

<style scoped>
.switcher {
  position: fixed;
  inset-inline: 0;
  bottom: calc(var(--dock-bottom) + var(--dock-height));
  margin: auto;
  width: fit-content;
  z-index: 5;
}
.handle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: var(--handle-height);
  background: transparent;
  touch-action: none;
  user-select: none;
  font: 13px var(--mono);
  color: #faf8f3;
}
.handle span {
  width: 32px;
  height: 4px;
  border-radius: 2px;
  background: #58ffb4;
}
.handle:focus-visible {
  outline-color: #8bf7dd;
  outline-offset: -3px;
}
.list {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  width: min(340px, 94vw);
  max-height: calc(100dvh - var(--workspace-top) - var(--workspace-bottom));
  overflow: auto;
  padding: 10px;
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--frame);
  border-radius: 14px;
  box-shadow: 0 12px 40px #0009;
}
strong {
  padding: 0 8px;
}
.list button {
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 46px;
  padding: 6px 10px;
  border: 1px solid transparent;
}
.list button[aria-current='true'] {
  border-color: var(--mint);
}
.icon,
.icon svg {
  color: var(--mint);
  width: 23px;
  height: 23px;
  margin: 0;
}
small {
  margin-left: auto;
  color: var(--sub);
}
</style>
