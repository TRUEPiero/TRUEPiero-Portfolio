import { createLandscape, type Pulse } from '~/utils/landscape'
import { isMobileLayout } from '~/utils/mobile-layout'

import type { Ref } from 'vue'

const FRAME_INTERVAL_MS = 1000 / 24
const MAX_FRAME_GAP_MS = 100
const PULSE_DURATION_SECONDS = 1.2
const DRAG_THRESHOLD_PX = 5

export function useWallpaper(isClassic: Ref<boolean>): Ref<HTMLCanvasElement | undefined> {
  const canvas = ref<HTMLCanvasElement>()
  const isHidden = ref(false)
  const prefersReducedMotion = ref(false)
  let motion: MediaQueryList
  let draw: ReturnType<typeof createLandscape>
  let seconds = 0
  let pulse: Pulse | undefined
  let press: AbortController | undefined

  // За пределами .shortcuts (у дока и под шапкой) целью бывает сам холст или корень.
  function isBackground(target: EventTarget | null) {
    return (
      target === canvas.value ||
      (target instanceof Element && target.matches('#desk, #desk > .shortcuts, body, html'))
    )
  }

  function begin(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || !isBackground(event.target)) {
      return
    }
    if (isMobileLayout() || document.querySelector('#desk.choosing, .desktop-menu')) {
      return
    }

    press?.abort()
    press = new AbortController()
    const options = { signal: press.signal, capture: true }

    function track(pointer: PointerEvent) {
      if (pointer.pointerId !== event.pointerId) {
        return
      }
      const { clientX: x, clientY: y } = pointer
      const moved = Math.hypot(x - event.clientX, y - event.clientY) >= DRAG_THRESHOLD_PX
      if (!moved && pointer.type === 'pointermove') {
        return
      }
      press?.abort()
      if (moved || pointer.type !== 'pointerup' || pointer.button !== 0) {
        return
      }
      if (pointer.target === event.target) {
        pulse = { x, y, progress: 0 }
      }
    }

    window.addEventListener('pointermove', track, options)
    window.addEventListener('pointerup', track, options)
    window.addEventListener('pointercancel', track, options)
    window.addEventListener('blur', () => press?.abort(), { signal: press.signal })
  }

  function resize() {
    if (!canvas.value) {
      return
    }
    press?.abort()
    pulse = undefined
    draw = createLandscape(canvas.value)
    draw?.(seconds)
  }

  function updateVisibility() {
    isHidden.value = document.hidden
    prefersReducedMotion.value = motion.matches
  }

  onMounted(() => {
    motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    updateVisibility()
    resize()
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', updateVisibility)
    motion.addEventListener('change', updateVisibility)

    watchEffect((onCleanup) => {
      const shouldAnimate = !isHidden.value && !prefersReducedMotion.value && !isClassic.value
      if (!shouldAnimate || !draw) {
        return
      }

      // До обработчиков document, которые закрывают выбор пары по нажатию снаружи.
      window.addEventListener('pointerdown', begin, true)
      let previous = performance.now()
      function animate(now: number) {
        const elapsed = now - previous
        if (elapsed >= FRAME_INTERVAL_MS) {
          const delta = Math.min(elapsed, MAX_FRAME_GAP_MS) / 1000
          seconds += delta
          if (pulse) {
            pulse.progress += delta / PULSE_DURATION_SECONDS
            if (pulse.progress >= 1) {
              pulse = undefined
            }
          }
          previous = now
          draw?.(seconds, pulse)
        }
        frame = requestAnimationFrame(animate)
      }
      let frame = requestAnimationFrame(animate)
      onCleanup(() => {
        cancelAnimationFrame(frame)
        window.removeEventListener('pointerdown', begin, true)
        press?.abort()
        if (pulse) {
          pulse = undefined
          draw?.(seconds)
        }
      })
    })
  })

  onUnmounted(() => {
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', updateVisibility)
    motion.removeEventListener('change', updateVisibility)
  })

  return canvas
}
