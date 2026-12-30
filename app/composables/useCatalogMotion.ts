import { reducedMotion } from '~/utils/window-motion'

const duration = 200
const easing = 'cubic-bezier(0.2, 0.75, 0.25, 1)'

export function useCatalogMotion() {
  const catalog = ref<HTMLElement>()
  const running = new Set<Animation>()
  let preference: MediaQueryList | undefined
  let observer: ResizeObserver | undefined

  function stop() {
    for (const effect of running) {
      effect.cancel()
    }
    running.clear()
  }

  onMounted(() => {
    preference = window.matchMedia(reducedMotion)
    preference.addEventListener('change', stop)
    const viewport = catalog.value?.closest('.content, #classic')
    if (viewport && 'ResizeObserver' in window) {
      observer = new ResizeObserver(stop)
      observer.observe(viewport, { box: 'border-box' })
    }
  })

  onBeforeUnmount(() => {
    preference?.removeEventListener('change', stop)
    observer?.disconnect()
    stop()
  })

  function move(element: Element | null, from?: DOMRect) {
    if (!element?.animate || preference?.matches) {
      return
    }
    const to = element.getBoundingClientRect()
    if (!to.width || !to.height) {
      return
    }

    let start: Keyframe = { opacity: 0, transform: 'translateY(8px)' }
    if (from?.width && from.height) {
      const dx = from.x - to.x
      const dy = from.y - to.y
      if (!dx && !dy && from.width === to.width && from.height === to.height) {
        return
      }
      start = {
        transformOrigin: 'top left',
        transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`,
      }
    }
    const end = { transformOrigin: 'top left', transform: 'none', opacity: 1 }
    const effect = element.animate([start, end], { duration, easing })
    running.add(effect)
    effect.onfinish = () => running.delete(effect)
  }

  // Снимаем текущий кадр до обновления v-show, в том числе при быстром вводе.
  async function rearrange() {
    const root = catalog.value
    if (!root || preference?.matches) {
      return
    }
    const cards = Array.from(root.querySelectorAll('.cards > .card'))
    const before = cards.map((card) => card.getBoundingClientRect())
    const highlight = root.querySelector('.highlight')?.getBoundingClientRect()
    stop()
    await nextTick()

    move(root.querySelector('.highlight'), highlight)
    cards.forEach((card, index) => move(card, before[index]))
  }

  // Конечные координаты нужны после возврата фокуса и прокрутки.
  function captureCover(trigger?: HTMLElement) {
    const card = trigger?.closest('.card')
    const preview = () => card?.querySelector('.enlarge') ?? card?.querySelector('.cover')
    const before = preview()?.getBoundingClientRect()
    stop()
    return () => move(preview() ?? null, before)
  }

  return { catalog, rearrange, captureCover }
}
