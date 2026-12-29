import { nextTick } from 'vue'

import { isMobileLayout } from './mobile-layout'

import type { AppId } from '~/data/apps'

const duration = { open: 220, restore: 210, minimize: 190, close: 140, resize: 200, snap: 160 }
const narrowDuration = 120
const optionsDuration = 130
const easing = 'cubic-bezier(0.2, 0.75, 0.25, 1)'
export const reducedMotion = '(prefers-reduced-motion: reduce)'
type Target = AppId | 'picker'
const running = new Map<Target, () => void>()

export function stopMotion(id: Target) {
  running.get(id)?.()
}

export function stopAllMotion() {
  running.forEach((stop) => stop())
}

function enabled() {
  return import.meta.client && !!Element.prototype.animate && !matchMedia(reducedMotion).matches
}

function frame(id: AppId) {
  return document.querySelector<HTMLElement>(`#windows > [data-id="${id}"]`)
}

function bounds(element?: Element | null) {
  const rect = element?.getBoundingClientRect()
  return rect?.width && rect.height ? rect : undefined
}

// Масштабируем относительно центра, не затрагивая координаты и размеры в хранилище.
function transform(base: DOMRect, target?: DOMRect) {
  if (!target) {
    return 'scale(0.96)'
  }
  const dx = target.x - base.x + (target.width - base.width) / 2
  const dy = target.y - base.y + (target.height - base.height) / 2
  return `translate(${dx}px, ${dy}px) scale(${target.width / base.width}, ${target.height / base.height})`
}

export function showOptions(element: HTMLElement) {
  if (!enabled()) {
    return
  }
  stopMotion('picker')
  const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: optionsDuration,
    easing,
  })
  function finish() {
    if (running.get('picker') === finish) {
      running.delete('picker')
      animation.cancel()
    }
  }
  running.set('picker', finish)
  void animation.finished.then(finish, finish)
}

// Снимаем видимое положение до команды, в том числе посреди встречного движения.
export function startMotion(
  id: AppId,
  kind: keyof typeof duration,
  source?: Element,
  onExit?: () => void,
) {
  if (!enabled()) {
    stopMotion(id)
    onExit?.()
    return
  }
  const element = frame(id)
  const before = kind === 'open' && !running.has(id) ? undefined : bounds(element)
  const opacity = element ? Number(getComputedStyle(element).opacity) : 1
  const narrow = isMobileLayout()
  let icon: DOMRect | undefined
  if (!narrow && kind === 'open') {
    icon = bounds(source)
  }
  if (!narrow && (kind === 'restore' || kind === 'minimize')) {
    icon = bounds(document.querySelector(`nav [data-open="${id}"]`))
  }
  stopMotion(id)

  let animation: Animation | undefined
  function finish() {
    if (running.get(id) !== finish) {
      return
    }
    running.delete(id)
    animation?.cancel()
    onExit?.()
  }
  running.set(id, finish)

  // Vue сначала применяет команду, затем уточняет границы после показа через v-show.
  queueMicrotask(async () => {
    await nextTick()
    await nextTick()
    if (running.get(id) !== finish) {
      return
    }
    const target = frame(id)
    const base = bounds(target)
    if (!target || !base) {
      finish()
      return
    }
    const from = { transform: transform(base, before ?? icon), opacity: before ? opacity : 0 }
    const to = { transform: 'none', opacity: 1 }
    if (onExit) {
      to.transform = icon ? transform(base, icon) : from.transform + ' scale(0.96)'
      to.opacity = 0
    }
    animation = target.animate([from, to], {
      duration: narrow ? narrowDuration : duration[kind],
      easing,
    })
    void animation.finished.then(finish, finish)
  })
}
