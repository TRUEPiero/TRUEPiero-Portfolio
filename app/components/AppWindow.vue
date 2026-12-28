<script setup lang="ts">
import { apps, type AppId } from '~/data/apps'
const props = defineProps<{ id: AppId }>()
const { windows, focus, minimized, close } = useDesktop()
const frame = ref<HTMLElement>()
const full = ref(false)
const left = ref(0)
const top = ref(0)
const storageKey = 'win' + props.id
let dragOffset: { x: number; y: number } | undefined

function place(x: number, y: number) {
  const element = frame.value!
  const area = element.parentElement!
  left.value = Math.max(0, Math.min(x, area.clientWidth - element.offsetWidth))
  top.value = Math.max(0, Math.min(y, area.clientHeight - element.offsetHeight))
}
function center() {
  const element = frame.value!
  const area = element.parentElement!
  const offset = (windows.value.indexOf(props.id) % 4) * 18
  place(
    (area.clientWidth - element.offsetWidth) / 2 + offset,
    (area.clientHeight - element.offsetHeight) / 2 + offset,
  )
}
function restore() {
  const element = frame.value!
  const saved = localStorage.getItem(storageKey)
  if (!saved) return center()
  const [x, y, width, height] = JSON.parse(saved) as [number, number, number, number]
  element.style.width = width + 'px'
  element.style.height = height + 'px'
  place(x, y)
}
function save() {
  const element = frame.value!
  if (innerWidth <= 760 || full.value || !element.offsetWidth) return
  localStorage.setItem(
    storageKey,
    JSON.stringify([left.value, top.value, element.offsetWidth, element.offsetHeight]),
  )
}
function startDrag(event: PointerEvent) {
  if (full.value || innerWidth <= 760) return
  const title = event.currentTarget as HTMLElement
  title.setPointerCapture(event.pointerId)
  dragOffset = { x: event.clientX - left.value, y: event.clientY - top.value }
}
function move(event: PointerEvent) {
  if (dragOffset) place(event.clientX - dragOffset.x, event.clientY - dragOffset.y)
}
function fit() {
  if (frame.value?.offsetWidth) place(left.value, top.value)
}
onMounted(() => {
  restore()
  window.addEventListener('resize', fit)
  window.addEventListener('pointerup', save)
})
onUnmounted(() => {
  window.removeEventListener('resize', fit)
  window.removeEventListener('pointerup', save)
})
</script>
<template>
  <section
    ref="frame"
    v-show="!minimized.includes(id)"
    :data-id="id"
    :aria-label="apps[id].title"
    :class="{ full }"
    :style="{ left: left + 'px', top: top + 'px', zIndex: windows.indexOf(id) + 1 }"
    @pointerdown="focus(id)"
    @focusin="focus(id)"
  >
    <div
      class="title"
      @pointerdown.self="startDrag"
      @pointermove="move"
      @lostpointercapture="dragOffset = undefined"
      @dblclick.self="full = !full"
    >
      <div class="controls">
        <button title="Закрыть" @click="close(id)">×</button>
        <button title="Свернуть" @click="minimized.push(id)">−</button>
        <button title="Развернуть" @click="full = !full">+</button>
      </div>
      {{ apps[id].title }}
    </div>
    <div class="content"><slot /></div>
  </section>
</template>
