<script setup lang="ts">
import { usePlacement } from '~/composables/usePlacement'
import { readSetting, writeSetting } from '~/utils/window-settings'
import type { Side } from '~/utils/window-placement'

type Point = { x: number; y: number }
type Shortcut = (typeof shortcuts)[number]
type Drag = {
  id: Shortcut
  pointerId: number
  start: Point
  origin: Point
  button: HTMLElement
}

const { open, classic, focusActive, active, windows } = useDesktop()
const { pin } = usePlacement()
const shortcuts = ['projects', 'lab', 'terminal'] as const
const dragThresholdPx = 5
const desktop = ref<HTMLElement>()
const menu = ref<HTMLElement>()
const menuPosition = ref<Point>()
const positions = ref<Partial<Record<Shortcut, Point>>>({})
// При сужении экрана ограничиваем только видимые координаты.
let saved: Partial<Record<Shortcut, Point>> = {}
const moving = ref<Shortcut>()
let drag: Drag | undefined
let suppressClick = false
let observer: ResizeObserver | undefined

function readPosition(id: Shortcut): Point | undefined {
  const raw = readSetting('shortcut-' + id)
  if (!raw) {
    return
  }
  try {
    const point: unknown = JSON.parse(raw)
    if (Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) {
      return { x: point[0], y: point[1] }
    }
  } catch {
    // Повреждённые координаты одного ярлыка не мешают восстановить остальные.
    return
  }
}

function constrain(element: HTMLElement, x: number, y: number): Point {
  const area = desktop.value
  if (!area) {
    return { x, y }
  }
  return {
    x: Math.max(0, Math.min(x, area.clientWidth - element.offsetWidth)),
    y: Math.max(0, Math.min(y, area.clientHeight - element.offsetHeight)),
  }
}

function positionStyle(point?: Point) {
  if (point) {
    return { left: point.x + 'px', top: point.y + 'px' }
  }
}

function restorePositions() {
  const area = desktop.value
  if (!area?.clientWidth || !area.clientHeight) {
    return
  }
  for (const [index, id] of shortcuts.entries()) {
    const button = area.querySelector<HTMLElement>(`[data-open="${id}"]`)
    if (!button) {
      continue
    }
    const point = saved[id] ?? { x: 14, y: 20 + index * (button.offsetHeight + 16) }
    positions.value[id] = constrain(button, point.x, point.y)
  }
}

function beginDrag(id: Shortcut, event: PointerEvent) {
  const button = event.currentTarget
  if (!event.isPrimary || event.button !== 0 || !(button instanceof HTMLElement)) {
    return
  }
  suppressClick = false
  button.setPointerCapture(event.pointerId)
  drag = {
    id,
    button,
    pointerId: event.pointerId,
    start: { x: event.clientX, y: event.clientY },
    origin: { x: button.offsetLeft, y: button.offsetTop },
  }
}

function move(event: PointerEvent) {
  if (!drag || drag.pointerId !== event.pointerId) {
    return
  }
  const dx = event.clientX - drag.start.x
  const dy = event.clientY - drag.start.y
  if (!moving.value && Math.hypot(dx, dy) < dragThresholdPx) {
    return
  }
  moving.value = drag.id
  positions.value[drag.id] = constrain(drag.button, drag.origin.x + dx, drag.origin.y + dy)
}

function finishDrag(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointerId) {
    return
  }
  const { id } = drag
  const point = positions.value[id]
  suppressClick = Boolean(moving.value)
  if (moving.value && point && event.type === 'pointerup') {
    saved[id] = point
    writeSetting('shortcut-' + id, JSON.stringify([point.x, point.y]))
  } else if (moving.value) {
    restorePositions()
  }
  drag = undefined
  moving.value = undefined
}

function guardClick(event: MouseEvent) {
  // После pointerup браузер может отправить click той же кнопке. Клавиатуру не блокируем.
  if (suppressClick && event.detail > 0) {
    event.stopImmediatePropagation()
    suppressClick = false
  }
}

async function showMenu(event?: MouseEvent) {
  const area = desktop.value
  if (!area || drag) {
    return
  }
  const bounds = area.getBoundingClientRect()
  const x = event ? event.clientX - bounds.left : 14
  const y = event ? event.clientY - bounds.top : 20
  menuPosition.value = { x: 0, y: 0 }
  await nextTick()
  if (menu.value) {
    menuPosition.value = constrain(menu.value, x, y)
    menu.value.querySelector('button')?.focus({ preventScroll: true })
  }
}

function closeMenu() {
  menuPosition.value = undefined
}

function dismissMenu() {
  closeMenu()
  desktop.value?.focus({ preventScroll: true })
}

function closeOutside(event: Event) {
  if (menu.value && !event.composedPath().includes(menu.value)) {
    closeMenu()
  }
}

function attach(side: Side) {
  const id = active.value
  if (!id) {
    return
  }
  closeMenu()
  pin(id, side, windows.value.length > 1)
  if (windows.value.length === 1) {
    void focusActive(id)
  }
}

function openSettings() {
  closeMenu()
  open('settings')
}

function resetShortcuts() {
  saved = {}
  for (const id of shortcuts) {
    writeSetting('shortcut-' + id, '')
  }
  restorePositions()
  dismissMenu()
}

function resizeDesktop() {
  const focused = document.activeElement
  const menuFocused = menu.value?.contains(focused)
  // При display: none браузер может сбросить фокус на body до вызова ResizeObserver.
  const lostFocus = menu.value && focused === document.body
  if (!desktop.value?.clientWidth && (menuFocused || lostFocus)) {
    closeMenu()
    void focusActive('home')
  } else if (menuFocused) {
    dismissMenu()
  } else {
    closeMenu()
  }
  if (moving.value) {
    suppressClick = true
  }
  drag = undefined
  moving.value = undefined
  restorePositions()
}

watch(classic, closeMenu)

onMounted(() => {
  for (const id of shortcuts) {
    const point = readPosition(id)
    if (point) {
      saved[id] = point
    }
  }
  restorePositions()
  if (desktop.value) {
    let width = desktop.value.clientWidth
    let height = desktop.value.clientHeight
    observer = new ResizeObserver(([entry]) => {
      if (!entry || (width === entry.target.clientWidth && height === entry.target.clientHeight)) {
        return
      }
      width = entry.target.clientWidth
      height = entry.target.clientHeight
      resizeDesktop()
    })
    observer.observe(desktop.value)
  }
  document.addEventListener('pointerdown', closeOutside, true)
  document.addEventListener('focusin', closeOutside)
})

onUnmounted(() => {
  observer?.disconnect()
  document.removeEventListener('pointerdown', closeOutside, true)
  document.removeEventListener('focusin', closeOutside)
})
</script>

<template>
  <aside
    ref="desktop"
    class="shortcuts"
    tabindex="0"
    aria-label="Рабочий стол"
    aria-keyshortcuts="Shift+F10"
    @contextmenu.self.prevent="showMenu"
    @keydown.shift.f10.prevent="showMenu()"
  >
    <AppIcon
      v-for="id in shortcuts"
      :id="id"
      :key="id"
      label
      class="shortcut"
      :class="{ moving: moving === id }"
      :style="positionStyle(positions[id])"
      @pointerdown="beginDrag(id, $event)"
      @pointermove="move"
      @pointerup="finishDrag"
      @pointercancel="finishDrag"
      @lostpointercapture="finishDrag"
      @click.capture="guardClick"
    />
    <div
      v-if="menuPosition"
      ref="menu"
      role="group"
      aria-label="Действия рабочего стола"
      class="desktop-menu"
      :style="positionStyle(menuPosition)"
      @contextmenu.prevent
      @keydown.esc.stop="dismissMenu"
    >
      <button @click="openSettings">Настройки</button>
      <button v-if="active" @click="attach('left')">Закрепить слева</button>
      <button v-if="active" @click="attach('right')">Закрепить справа</button>
      <button @click="resetShortcuts">Сбросить ярлыки</button>
    </div>
  </aside>
</template>

<style scoped>
.shortcuts {
  position: absolute;
  inset: 48px 0 98px;
  display: block;
  overflow: clip;
  user-select: none;
}

.shortcuts:focus-visible {
  outline: 2px solid #58ffb4;
  outline-offset: -2px;
}

.shortcut {
  position: absolute;
  touch-action: none;
}

.moving {
  cursor: grabbing;
  background: #58ffb41a;
}

.desktop-menu {
  position: absolute;
  z-index: 2;
  display: grid;
  gap: 4px;
  max-height: 100%;
  overflow: auto;
  padding: 6px;
  border: 1px solid var(--frame);
  border-radius: 8px;
  background: var(--bg);
  box-shadow: 0 12px 32px #0006;
}

.desktop-menu button {
  width: auto;
  padding: 12px 16px;
  text-align: left;
  color: var(--text);
  text-shadow: none;
}

.desktop-menu button:hover,
.desktop-menu button:focus-visible {
  color: var(--mint);
  background: var(--card);
  outline-offset: -2px;
}

@media (max-width: 760px) {
  .shortcuts {
    display: none;
  }
}
</style>
