<script setup lang="ts">
import { usePlacement } from '~/composables/usePlacement'
import { apps } from '~/data/apps'
import { isMobileLayout } from '~/utils/mobile-layout'
import { startMotion, stopMotion } from '~/utils/window-motion'
import { rememberViewport } from '~/utils/window-preview'
import { parseGeometry, readSetting, writeSetting } from '~/utils/window-settings'

import type { AppId } from '~/data/apps'
import type { Side } from '~/utils/window-placement'

type SnapTarget = Side | 'top'

type Geometry = {
  x: number
  y: number
  width: number
  height: number
}

const props = defineProps<{ id: AppId; narrow: boolean }>()

const { windows, active, focus, minimized, leaving, minimize, close, classic } = useDesktop()
const { pin, boxes, area: workspace, sideOf, detach } = usePlacement()
const side = computed(() => sideOf(props.id))
const storageKey = 'win' + props.id
const cascadeStepPx = 18
const cascadePositions = 4
const snapThresholdPx = 12

const frame = ref<HTMLElement>()
const content = ref<HTMLElement>()
const snapPreview = ref<SnapTarget>()
const minimizeButton = ref<HTMLButtonElement>()
const maximizeButton = ref<HTMLButtonElement>()
const isMaximized = ref(false)
const left = ref(0)
const top = ref(0)
type Point = { x: number; y: number }
let drag: { start: Point; relative?: Point; offset?: Point } | undefined
let gesture: (Geometry & { pointerId: number }) | undefined
let hasRestoredGeometry = false

const sizeAction = computed(() => (isMaximized.value ? 'Восстановить размер' : 'Развернуть'))
const isMinimized = computed(() => minimized.value.includes(props.id))
const isLeaving = computed(() => leaving.value.includes(props.id))
const isNormal = computed(() => !classic.value && !isMaximized.value && !isMinimized.value)
const frameStyle = computed(() => ({
  left: left.value + 'px',
  top: top.value + 'px',
  zIndex: isLeaving.value ? windows.value.length + 1 : windows.value.indexOf(props.id) + 1,
}))

function toggleSize() {
  if (!isMobileLayout()) {
    startMotion(props.id, 'resize')
    detach(props.id)
    isMaximized.value = !isMaximized.value
  }
}

function isNormalDesktopWindow() {
  return isNormal.value && !props.narrow && !isMobileLayout()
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

function geometry(element: HTMLElement): Geometry {
  return {
    x: left.value,
    y: top.value,
    width: element.offsetWidth,
    height: element.offsetHeight,
  }
}

function beginGesture(event: PointerEvent) {
  focus(props.id)
  const element = frame.value
  if (!event.isPrimary || !isNormalDesktopWindow() || !element) {
    return
  }

  if (event.target === element) {
    stopMotion(props.id)
  }
  gesture = { pointerId: event.pointerId, ...geometry(element) }
}

function findSnapTarget(event: PointerEvent, area: HTMLElement): SnapTarget | undefined {
  const bounds = area.getBoundingClientRect()
  if (event.clientY <= bounds.top + snapThresholdPx) {
    return 'top'
  }
  if (event.clientX <= bounds.left + snapThresholdPx) {
    return 'left'
  }
  if (event.clientX >= bounds.right - snapThresholdPx) {
    return 'right'
  }
}

function clearDrag() {
  drag = undefined
  snapPreview.value = undefined
}

function finishGesture(event: PointerEvent) {
  if (gesture?.pointerId !== event.pointerId) {
    return
  }

  const start = gesture
  const target = snapPreview.value
  const wasDragging = drag !== undefined
  gesture = undefined
  clearDrag()
  const element = frame.value
  if (event.type === 'pointercancel' || target === 'top') {
    // При восстановлении из полного экрана возвращаем положение до перетаскивания.
    if (wasDragging) {
      left.value = start.x
      top.value = start.y
    }
    if (event.type === 'pointerup' && isNormalDesktopWindow()) {
      startMotion(props.id, 'snap')
      detach(props.id)
      isMaximized.value = true
    }
    return
  }
  if (!isNormalDesktopWindow() || !element) {
    return
  }

  if (target) {
    pin(props.id, target, windows.value.length > 1)
    return
  }
  saveGeometry(element, start)
}

// При отделении оставляем последний размер и положение обычного окна.
watch(
  () => {
    const current = sideOf(props.id)
    return current && { ...boxes.value[current], height: workspace.value.height }
  },
  (box) => {
    const element = frame.value
    if (!box || !element) {
      return
    }
    isMaximized.value = false
    hasRestoredGeometry = true
    element.style.width = box.width + 'px'
    element.style.height = box.height + 'px'
    left.value = box.x
    top.value = 0
  },
  { flush: 'sync' },
)

watch([isMinimized, isLeaving], ([hidden, exiting]) => {
  if (hidden && content.value) {
    rememberViewport(content.value)
  }
  if (hidden || exiting) {
    detach(props.id)
  }
})

function saveGeometry(element: HTMLElement, start: Geometry) {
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

  detach(props.id)
  place(left.value, top.value)
  writeSetting(storageKey, JSON.stringify([left.value, top.value, width, height]))
}

function startDrag(event: PointerEvent) {
  const title = event.currentTarget
  if (gesture?.pointerId !== event.pointerId || !(title instanceof HTMLElement)) {
    return
  }

  title.setPointerCapture(event.pointerId)
  drag = { start: { x: event.clientX, y: event.clientY } }
  if (frame.value && getComputedStyle(frame.value).transform !== 'none') {
    const visible = title.getBoundingClientRect()
    drag.relative = {
      x: (event.clientX - visible.left) / visible.width,
      y: (event.clientY - visible.top) / visible.height,
    }
  }
}

function move(event: PointerEvent) {
  if (!drag || gesture?.pointerId !== event.pointerId || !isNormalDesktopWindow()) {
    return
  }
  if (!drag.offset) {
    const { start, relative } = drag
    if (event.clientX === start.x && event.clientY === start.y) {
      return
    }
    stopMotion(props.id)
    let grab = start
    // После снятия масштаба находим ту же точку в заголовке обычного размера.
    if (relative && event.currentTarget instanceof HTMLElement) {
      const title = event.currentTarget.getBoundingClientRect()
      grab = {
        x: title.left + relative.x * title.width,
        y: title.top + relative.y * title.height,
      }
    }
    drag.offset = { x: grab.x - left.value, y: grab.y - top.value }
  }
  const area = frame.value?.parentElement
  snapPreview.value = area ? findSnapTarget(event, area) : undefined
  place(event.clientX - drag.offset.x, event.clientY - drag.offset.y)
}

function fit() {
  gesture = undefined
  clearDrag()
  const element = frame.value
  if (!isNormalDesktopWindow() || !element?.offsetWidth || !element.offsetHeight) {
    return
  }

  if (side.value) {
    return
  }
  if (hasRestoredGeometry) {
    place(left.value, top.value)
    return
  }

  restoreGeometry(element)
  hasRestoredGeometry = true
}

// Переносим фокус до удаления элементов управления из DOM.
watch(
  () => props.narrow,
  (narrow) => {
    if (narrow && document.activeElement === maximizeButton.value) {
      minimizeButton.value?.focus({ preventScroll: true })
    }
  },
  { flush: 'pre' },
)

watch([isNormal, () => props.narrow], async () => {
  await nextTick()
  fit()
})

onMounted(() => {
  fit()
  window.addEventListener('resize', fit)
  window.addEventListener('pointerup', finishGesture, true)
  window.addEventListener('pointercancel', finishGesture, true)
})

onBeforeUnmount(() => detach(props.id))

onUnmounted(() => {
  window.removeEventListener('resize', fit)
  window.removeEventListener('pointerup', finishGesture, true)
  window.removeEventListener('pointercancel', finishGesture, true)
})
</script>

<template>
  <section
    v-show="!isMinimized || isLeaving"
    ref="frame"
    tabindex="-1"
    :data-id="id"
    :aria-label="apps[id].title"
    :class="{ active: active === id, full: isMaximized, pinned: side, leaving: isLeaving }"
    :style="frameStyle"
    @pointerdown.capture="beginGesture"
    @focusin="focus(id)"
  >
    <div
      class="title"
      @pointerdown.self="startDrag"
      @pointermove="move"
      @lostpointercapture="clearDrag"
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
    <div ref="content" class="content"><slot /></div>
    <Teleport v-if="snapPreview && isNormal && !narrow" to="#windows">
      <div :data-snap="snapPreview" :style="{ zIndex: windows.length + 1 }" aria-hidden="true" />
    </Teleport>
  </section>
</template>

<style scoped>
.leaving {
  pointer-events: none;
}

.pinned {
  resize: none;
}

[data-snap] {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border: 2px solid var(--mint);
  border-radius: 9px;
  background: color-mix(in srgb, var(--mint) 16%, transparent);
}

[data-snap='left'] {
  right: 50%;
}

[data-snap='right'] {
  left: 50%;
}
</style>
