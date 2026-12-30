<script setup lang="ts">
import AppIcon from '~/components/AppIcon.vue'
import { usePlacement } from '~/composables/usePlacement'
import { apps } from '~/data/apps'
import { windowPreview } from '~/utils/window-preview'

import type { AppId } from '~/data/apps'

const props = defineProps<{ disabled: boolean }>()
const { windows, active, minimized, open } = useDesktop()
const { boxes } = usePlacement()
const dividerX = computed(() => boxes.value.right.x)
const hoverDelay = 300
const crossingDelay = 150
const gap = 12
const cardWidth = 280
const maxHeight = 190
const minHeight = 110
const inset = 9
const captionHeight = 36

const dock = ref<HTMLElement>()
const snapshot = ref<HTMLElement>()
const preview = shallowRef<ReturnType<typeof layout>>()
let timer: ReturnType<typeof setTimeout> | undefined
let hovered: AppId | undefined
let tabbing = false

function layout(id: AppId, icon: HTMLElement) {
  const content = document.querySelector<HTMLElement>(`#windows > [data-id="${id}"] > .content`)
  if (!dock.value || !content || props.disabled) {
    return
  }
  const top = dock.value.getBoundingClientRect().top
  const height = Math.min(maxHeight, top - gap * 2)
  if (height < minHeight) {
    return
  }
  const view = windowPreview(content)
  if (!view) {
    return
  }
  const bounds = icon.getBoundingClientRect()
  const centered = bounds.left + (bounds.width - cardWidth) / 2
  const left = Math.max(gap, Math.min(centered, innerWidth - cardWidth - gap))
  const scale = Math.min(
    (cardWidth - inset * 2) / view.width,
    (height - captionHeight - inset * 2) / view.height,
    1,
  )
  return {
    id,
    view,
    scale,
    left: left + 'px',
    bottom: innerHeight - top + gap + 'px',
  }
}

function dismiss() {
  cancelTimer()
  preview.value = undefined
}

function cancelTimer() {
  clearTimeout(timer)
}

function show(id: AppId, icon: HTMLElement) {
  if (!windows.value.includes(id) || document.querySelector('dialog[open]')) {
    return
  }
  preview.value = layout(id, icon)
}

function hover(id: AppId, event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.buttons || hovered === id) {
    return
  }
  hovered = id
  if (preview.value?.id === id) {
    cancelTimer()
    return
  }
  dismiss()
  const icon = event.currentTarget
  if (!props.disabled && windows.value.includes(id) && icon instanceof HTMLElement) {
    timer = setTimeout(() => show(id, icon), hoverDelay)
  }
}

function leave() {
  hovered = undefined
  cancelTimer()
  if (preview.value) {
    timer = setTimeout(dismiss, crossingDelay)
  }
}

function focusIcon(id: AppId, event: FocusEvent) {
  if (tabbing && event.currentTarget instanceof HTMLElement) {
    tabbing = false
    show(id, event.currentTarget)
  }
}

function activate(id: AppId) {
  dismiss()
  open(id)
}

function keydown(event: KeyboardEvent) {
  tabbing = event.key === 'Tab'
  if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
    dismiss()
  }
}

function pointerDown(event: PointerEvent) {
  tabbing = false
  if (!(event.target instanceof Element && event.target.closest('.dock-preview'))) {
    dismiss()
  }
}

watch(snapshot, (host) => {
  if (host) {
    preview.value?.view.render(host)
  }
})
watch([() => props.disabled, windows, minimized, dividerX], dismiss, { deep: true })

onMounted(() => {
  window.addEventListener('resize', dismiss)
  window.addEventListener('blur', dismiss)
  document.addEventListener('focusin', dismiss, true)
  document.addEventListener('pointerdown', pointerDown, true)
  document.addEventListener('keydown', keydown, true)
})

onBeforeUnmount(() => {
  dismiss()
  window.removeEventListener('resize', dismiss)
  window.removeEventListener('blur', dismiss)
  document.removeEventListener('focusin', dismiss, true)
  document.removeEventListener('pointerdown', pointerDown, true)
  document.removeEventListener('keydown', keydown, true)
})
</script>

<template>
  <nav ref="dock" aria-label="Приложения">
    <AppIcon
      v-for="(_, id) in apps"
      :id="id"
      :key="id"
      :aria-current="id === active ? 'true' : undefined"
      @pointermove="hover(id, $event)"
      @pointerleave="leave"
      @focusin="focusIcon(id, $event)"
      @blur="dismiss"
      @click.capture="dismiss"
    />
  </nav>
  <div
    v-if="preview"
    :key="preview.id"
    class="dock-preview"
    aria-hidden="true"
    :style="{ left: preview.left, bottom: preview.bottom, width: cardWidth + 'px' }"
    @pointerenter="cancelTimer"
    @pointerleave="leave"
    @pointerdown.prevent
    @click="activate(preview.id)"
  >
    <div class="caption">
      <strong>{{ apps[preview.id].title }}</strong>
      <span v-if="minimized.includes(preview.id)">Свёрнуто</span>
    </div>
    <div
      class="viewport"
      inert
      :style="{
        width: preview.view.width * preview.scale + 'px',
        height: preview.view.height * preview.scale + 'px',
      }"
    >
      <div
        ref="snapshot"
        class="snapshot"
        :style="{
          width: preview.view.width + 'px',
          height: preview.view.height + 'px',
          transform: 'scale(' + preview.scale + ')',
        }"
      />
    </div>
  </div>
</template>

<style scoped>
.dock-preview {
  position: fixed;
  z-index: 6;
  padding: 0 8px 8px;
  cursor: pointer;
  user-select: none;
  color: var(--text);
  background: var(--card);
  border: 1px solid var(--frame);
  border-radius: 10px;
  box-shadow: 0 12px 32px #0006;
}

.dock-preview:hover {
  border-color: var(--mint);
}

.caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px;
  height: 36px;
  font: 14px var(--mono);
}

.caption span {
  color: var(--mint);
  font-size: 12px;
}

.viewport {
  overflow: clip;
  pointer-events: none;
  margin: auto;
  border-radius: 5px;
  background: var(--bg);
}

.snapshot {
  transform-origin: top left;
  container-type: inline-size;
}
</style>
