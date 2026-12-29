import { createLandscape } from '~/utils/landscape'

import type { Ref } from 'vue'

const FRAME_INTERVAL_MS = 1000 / 24
const MAX_FRAME_GAP_MS = 100

export function useWallpaper(isClassic: Ref<boolean>): Ref<HTMLCanvasElement | undefined> {
  const canvas = ref<HTMLCanvasElement>()
  const isHidden = ref(false)
  const prefersReducedMotion = ref(false)
  let motion: MediaQueryList
  let draw: ReturnType<typeof createLandscape>
  let seconds = 0

  function resize() {
    if (!canvas.value) {
      return
    }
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

      let previous = performance.now()
      function animate(now: number) {
        const elapsed = now - previous
        if (elapsed >= FRAME_INTERVAL_MS) {
          seconds += Math.min(elapsed, MAX_FRAME_GAP_MS) / 1000
          previous = now
          draw?.(seconds)
        }
        frame = requestAnimationFrame(animate)
      }
      let frame = requestAnimationFrame(animate)
      onCleanup(() => cancelAnimationFrame(frame))
    })
  })

  onUnmounted(() => {
    window.removeEventListener('resize', resize)
    document.removeEventListener('visibilitychange', updateVisibility)
    motion.removeEventListener('change', updateVisibility)
  })

  return canvas
}
