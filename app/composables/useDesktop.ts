import { isMobileLayout } from '~/utils/mobile-layout'
import { startMotion } from '~/utils/window-motion'

import type { AppId } from '~/data/apps'

export function useDesktop() {
  const windows = useState<AppId[]>('windows', () => ['home'])
  const minimized = useState<AppId[]>('minimized', () => [])
  const leaving = useState<AppId[]>('leaving', () => [])
  const launches = useState<Partial<Record<AppId, number>>>('launches', () => ({}))
  const classic = useState('classic', () => false)
  const light = useState('light', () => false)
  const blue = useState('blue', () => false)
  const message = useState('message', () => '')

  const active = computed(() => windows.value.findLast((id) => !minimized.value.includes(id)))

  // Поднятие окна указателем не должно менять фокус внутри приложения.
  function focus(id: AppId) {
    if (windows.value.at(-1) === id) {
      return
    }
    windows.value = [...windows.value.filter((key) => key !== id), id]
  }

  async function focusActive(fallback: AppId) {
    await nextTick()
    if (classic.value) {
      return
    }
    const id = active.value
    if (!id) {
      document.querySelector<HTMLElement>(`#desk nav [data-open="${fallback}"]`)?.focus()
      return
    }
    const frame = document.querySelector<HTMLElement>(`#windows [data-id="${id}"]`)
    const target = frame?.querySelector<HTMLInputElement>('#cmd') ?? frame
    target?.focus({ preventScroll: true })
    if (target?.id === 'cmd' && isMobileLayout()) {
      target.scrollIntoView({ block: 'nearest' })
    }
  }

  function open(id: AppId, source?: Element) {
    if (!windows.value.includes(id)) {
      startMotion(id, 'open', source)
      // Новый ключ заменяет закрытое окно, даже если его выход ещё не завершён.
      launches.value[id] = (launches.value[id] ?? 0) + 1
    } else if (minimized.value.includes(id)) {
      startMotion(id, 'restore')
    } else if (active.value !== id && isMobileLayout()) {
      startMotion(id, 'open')
    }
    classic.value = false
    minimized.value = minimized.value.filter((key) => key !== id)
    focus(id)
    void focusActive(id)
  }

  function exit(id: AppId, kind: 'close' | 'minimize') {
    leaving.value.push(id)
    startMotion(id, kind, undefined, () => {
      leaving.value = leaving.value.filter((key) => key !== id)
    })
  }

  function revealPrevious(id: AppId) {
    if (active.value && isMobileLayout()) {
      startMotion(active.value, 'open')
    }
    void focusActive(id)
  }

  function minimize(id: AppId) {
    exit(id, 'minimize')
    minimized.value.push(id)
    revealPrevious(id)
  }

  function close(id: AppId) {
    exit(id, 'close')
    windows.value = windows.value.filter((key) => key !== id)
    minimized.value = minimized.value.filter((key) => key !== id)
    revealPrevious(id)
  }

  return {
    windows,
    launches,
    leaving,
    minimized,
    active,
    classic,
    light,
    blue,
    message,
    open,
    focus,
    focusActive,
    minimize,
    close,
  }
}
