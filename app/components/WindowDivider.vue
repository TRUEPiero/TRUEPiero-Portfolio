<script setup lang="ts">
import { usePlacement } from '~/composables/usePlacement'
import { stopMotion } from '~/utils/window-motion'
import { minWindowWidth, splitWindows } from '~/utils/window-placement'

const { area, ratio, boxes, members, save, sideOf, offer } = usePlacement()
const { windows, active, focusActive } = useDesktop()
const divider = ref<HTMLElement>()
const stepPx = 16
const edge = computed(() => boxes.value.right.x)
// В DOM разделитель идёт после окон. На одном уровне он выше участника,
// но ниже постороннего окна, которое пользователь вывел вперёд.
const layer = computed(() => windows.value.findLastIndex((id) => sideOf(id)) + 1)
let drag: { id: number; offset: number; initial: number } | undefined

function begin(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || !divider.value) {
    return
  }
  // После сдвига под исходной точкой может оказаться картинка. Её dragstart отменяет жест.
  event.preventDefault()
  divider.value.focus({ preventScroll: true })
  divider.value.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, offset: event.clientX - edge.value, initial: ratio.value }
}

function setEdge(position: number) {
  for (const id of Object.values(members.value)) {
    if (id) {
      stopMotion(id)
    }
  }
  const width = area.value.width
  ratio.value = splitWindows(width, position).right.x / width
}

function move(event: PointerEvent) {
  if (drag?.id === event.pointerId) {
    setEdge(event.clientX - drag.offset)
  }
}

function commit(initial: number) {
  const width = area.value.width
  if (splitWindows(width, initial * width).right.x !== edge.value) {
    save('left')
    save('right')
  }
}

function finish(event: PointerEvent) {
  if (drag?.id === event.pointerId) {
    const initial = drag.initial
    drag = undefined
    commit(initial)
  }
}

function cancel() {
  if (drag) {
    ratio.value = drag.initial
    drag = undefined
  }
}

function adjust(event: KeyboardEvent) {
  if (!drag) {
    const initial = ratio.value
    setEdge(edge.value + (event.key === 'ArrowLeft' ? -stepPx : stepPx))
    commit(initial)
  }
}

watch([area, () => members.value.left, () => members.value.right], cancel)
onBeforeUnmount(() => {
  cancel()
  if (divider.value === document.activeElement && active.value) {
    void focusActive(active.value)
  }
})
</script>

<template>
  <div
    ref="divider"
    class="divider"
    role="separator"
    tabindex="0"
    aria-label="Ширина закреплённых окон"
    aria-orientation="vertical"
    :aria-valuemin="minWindowWidth"
    :aria-valuemax="area.width - minWindowWidth"
    :aria-valuenow="edge"
    :style="{ left: edge + 'px', '--layer': layer, '--front': windows.length + 2 }"
    :class="{ raised: offer }"
    @pointerdown="begin"
    @pointermove="move"
    @pointerup="finish"
    @pointercancel="cancel"
    @lostpointercapture="cancel"
    @keydown.esc="cancel"
    @keydown.left.right.prevent="adjust"
  />
</template>

<style scoped>
.divider {
  position: absolute;
  z-index: var(--layer);
  inset-block: 0;
  width: 10px;
  transform: translateX(-50%);
  display: grid;
  place-items: center;
  pointer-events: auto;
  cursor: col-resize;
  touch-action: none;
  outline-offset: -3px;
}

.divider.raised,
.divider:focus-visible {
  z-index: var(--front);
}

.divider::after {
  content: '';
  width: 4px;
  height: min(44px, 60%);
  border-radius: 4px;
  background: var(--frame);
}

.divider:is(:hover, :focus-visible, :active)::after {
  background: var(--mint);
}
</style>
