<script setup lang="ts">
import { apps } from '~/data/apps'
import { parseGeometry, readSetting, writeSetting } from '~/utils/window-settings'

import type { AppId } from '~/data/apps'

type WindowGesture = {
  pointerId: number
  x: number
  y: number
  width: number
  height: number
}

const props = defineProps<{ id: AppId; narrow: boolean }>()

const { windows, focus, minimized, minimize, close, classic } = useDesktop()
const storageKey = 'win' + props.id
const mobileMaxWidthPx = 760
const cascadeStepPx = 18
const cascadePositions = 4

const frame = ref<HTMLElement>()
const minimizeButton = ref<HTMLButtonElement>()
const maximizeButton = ref<HTMLButtonElement>()
const isMaximized = ref(false)
const left = ref(0)
const top = ref(0)
let dragOffset: { x: number; y: number } | undefined
let gesture: WindowGesture | undefined
let hasRestoredGeometry = false

const sizeAction = computed(() => (isMaximized.value ? 'Восстановить размер' : 'Развернуть'))
const isMinimized = computed(() => minimized.value.includes(props.id))
const isNormal = computed(() => !classic.value && !isMaximized.value && !isMinimized.value)
const frameStyle = computed(() => ({
  left: left.value + 'px',
  top: top.value + 'px',
  zIndex: windows.value.indexOf(props.id) + 1,
}))

function toggleSize() {
  if (innerWidth > mobileMaxWidthPx) {
    isMaximized.value = !isMaximized.value
  }
}

function isNormalDesktopWindow() {
  return isNormal.value && innerWidth > mobileMaxWidthPx
}

function place(x: number, y: number) {
  const element = frame.value
  const area = element?.parentElement
  if (!element || !area) {
    return
  }

  left.value = Math.max(0, Math.min(x, area.clientWidth - element.offsetWidth))
  top.value = Math.max(0, Math.min(y, area.clientHeight - element.offsetHeight))
}

function restoreGeometry(element: HTMLElement) {
  const saved = parseGeometry(readSetting(storageKey))
  if (saved) {
    const [x, y, width, height] = saved
    element.style.width = width + 'px'
    element.style.height = height + 'px'
    place(x, y)
    return
  }

  const area = element.parentElement
  if (!area) {
    return
  }
  const offset = (windows.value.indexOf(props.id) % cascadePositions) * cascadeStepPx
  place(
    (area.clientWidth - element.offsetWidth) / 2 + offset,
    (area.clientHeight - element.offsetHeight) / 2 + offset,
  )
}

function beginGesture(event: PointerEvent) {
  focus(props.id)
  const element = frame.value
  if (!event.isPrimary || !isNormalDesktopWindow() || !element) {
    return
  }

  gesture = {
    pointerId: event.pointerId,
    x: left.value,
    y: top.value,
    width: element.offsetWidth,
    height: element.offsetHeight,
  }
}

function finishGesture(event: PointerEvent) {
  if (gesture?.pointerId !== event.pointerId) {
    return
  }

  const start = gesture
  gesture = undefined
  dragOffset = undefined
  const element = frame.value
  if (event.type === 'pointercancel' || !isNormalDesktopWindow() || !element) {
    return
  }

  const { offsetWidth: width, offsetHeight: height } = element
  if (!width || !height) {
    return
  }

  // Учитываем и перемещение за заголовок, и изменение размера средствами браузера.
  const hasMoved = start.x !== left.value || start.y !== top.value
  const hasResized = start.width !== width || start.height !== height
  if (!hasMoved && !hasResized) {
    return
  }

  place(left.value, top.value)
  writeSetting(storageKey, JSON.stringify([left.value, top.value, width, height]))
}

function startDrag(event: PointerEvent) {
  const title = event.currentTarget
  if (gesture?.pointerId !== event.pointerId || !(title instanceof HTMLElement)) {
    return
  }

  title.setPointerCapture(event.pointerId)
  dragOffset = { x: event.clientX - left.value, y: event.clientY - top.value }
}

function move(event: PointerEvent) {
  if (dragOffset && gesture?.pointerId === event.pointerId) {
    place(event.clientX - dragOffset.x, event.clientY - dragOffset.y)
  }
}

function fit() {
  gesture = undefined
  dragOffset = undefined
  const element = frame.value
  if (!isNormalDesktopWindow() || !element?.offsetWidth || !element.offsetHeight) {
    return
  }

  if (hasRestoredGeometry) {
    place(left.value, top.value)
    return
  }

  restoreGeometry(element)
  hasRestoredGeometry = true
}

// Переносим фокус до удаления кнопки разворачивания из DOM.
watch(
  () => props.narrow,
  (narrow) => {
    if (narrow && document.activeElement === maximizeButton.value) {
      minimizeButton.value?.focus({ preventScroll: true })
    }
  },
  { flush: 'pre' },
)

watch(isNormal, async () => {
  await nextTick()
  fit()
})

onMounted(() => {
  fit()
  window.addEventListener('resize', fit)
  window.addEventListener('pointerup', finishGesture, true)
  window.addEventListener('pointercancel', finishGesture, true)
})

onUnmounted(() => {
  window.removeEventListener('resize', fit)
  window.removeEventListener('pointerup', finishGesture, true)
  window.removeEventListener('pointercancel', finishGesture, true)
})
</script>

<template>
  <section
    v-show="!isMinimized"
    ref="frame"
    tabindex="-1"
    :data-id="id"
    :aria-label="apps[id].title"
    :class="{ full: isMaximized }"
    :style="frameStyle"
    @pointerdown.capture="beginGesture"
    @focusin="focus(id)"
  >
    <div
      class="title"
      @pointerdown.self="startDrag"
      @pointermove="move"
      @lostpointercapture="dragOffset = undefined"
      @dblclick.self="toggleSize"
    >
      <div class="controls">
        <button ref="minimizeButton" aria-label="Свернуть" title="Свернуть" @click="minimize(id)">
          −
        </button>
        <button
          v-if="!narrow"
          ref="maximizeButton"
          class="maximize"
          :aria-label="sizeAction"
          :title="sizeAction"
          @click="toggleSize"
        >
          {{ isMaximized ? '↙' : '□' }}
        </button>
        <button aria-label="Закрыть" title="Закрыть" @click="close(id)">×</button>
      </div>
      {{ apps[id].title }}
    </div>
    <div class="content"><slot /></div>
  </section>
</template>
