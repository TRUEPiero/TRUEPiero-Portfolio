import type { AppId } from '~/data/apps'

export function useDesktop() {
  const windows = useState<AppId[]>('windows', () => ['home'])
  const minimized = useState<AppId[]>('minimized', () => [])
  const classic = useState('classic', () => false)
  const light = useState('light', () => false)
  const blue = useState('blue', () => false)
  const message = useState('message', () => '')
  function focus(id: AppId) {
    windows.value = [...windows.value.filter((key) => key !== id), id]
  }
  function open(id: AppId) {
    classic.value = false
    minimized.value = minimized.value.filter((key) => key !== id)
    focus(id)
  }
  function close(id: AppId) {
    windows.value = windows.value.filter((key) => key !== id)
    minimized.value = minimized.value.filter((key) => key !== id)
  }
  return { windows, minimized, classic, light, blue, message, open, focus, close }
}
