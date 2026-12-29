import type { AppId } from '~/data/apps'

export function useDesktop() {
  const windows = useState<AppId[]>('windows', () => ['home'])
  const minimized = useState<AppId[]>('minimized', () => [])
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
  }

  function open(id: AppId) {
    classic.value = false
    minimized.value = minimized.value.filter((key) => key !== id)
    focus(id)
    void focusActive(id)
  }

  function minimize(id: AppId) {
    minimized.value.push(id)
    void focusActive(id)
  }

  function close(id: AppId) {
    windows.value = windows.value.filter((key) => key !== id)
    minimized.value = minimized.value.filter((key) => key !== id)
    void focusActive(id)
  }

  return {
    windows,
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
