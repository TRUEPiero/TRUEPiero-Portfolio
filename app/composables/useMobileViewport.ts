export function useMobileViewport(mobile: Ref<boolean>) {
  const insets = ref<Record<string, string>>({})

  watch(mobile, (enabled, _, onCleanup) => {
    const viewport = window.visualViewport
    if (!enabled || !viewport) {
      insets.value = {}
      return
    }

    const update = async () => {
      // При ручном масштабировании оставляем перемещение страницы браузеру.
      if (viewport.scale !== 1) {
        insets.value = {}
        return
      }
      const bottom = Math.max(0, innerHeight - viewport.height - viewport.offsetTop)
      insets.value = {
        '--view-top': viewport.offsetTop + 'px',
        '--view-bottom': bottom + 'px',
      }
      await nextTick()
      if (document.activeElement?.id === 'cmd') {
        document.activeElement.scrollIntoView({ block: 'nearest' })
      }
    }

    void update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    onCleanup(() => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    })
  })

  return insets
}
