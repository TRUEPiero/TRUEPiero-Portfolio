type Viewport = {
  width: number
  height: number
  scroll: Map<Element, { left: number; top: number }>
}

// После v-show браузер возвращает нули. Храним только размеры и прокрутку,
// саму копию создаём при запросе из дока.
const hiddenViews = new WeakMap<HTMLElement, Viewport>()

function measure(content: HTMLElement): Viewport {
  const scroll: Viewport['scroll'] = new Map()
  for (const element of [content, ...content.querySelectorAll('*')]) {
    if (element.scrollTop || element.scrollLeft) {
      scroll.set(element, { left: element.scrollLeft, top: element.scrollTop })
    }
  }
  return { width: content.offsetWidth, height: content.offsetHeight, scroll }
}

export function rememberViewport(content: HTMLElement) {
  if (content.offsetWidth && content.offsetHeight) {
    hiddenViews.set(content, measure(content))
  }
}

export function windowPreview(content: HTMLElement) {
  const view = content.offsetWidth ? measure(content) : hiddenViews.get(content)
  if (!view?.width || !view.height) {
    return
  }

  function render(host: HTMLElement) {
    const copy = content.cloneNode(true)
    if (!(copy instanceof HTMLElement)) {
      return
    }
    const originals = [content, ...content.querySelectorAll('*')]
    const copies = [copy, ...copy.querySelectorAll('*')]
    copies.forEach((element, index) => {
      const original = originals[index]
      element.removeAttribute('id')
      element.removeAttribute('autofocus')
      element.removeAttribute('tabindex')
      if (element instanceof HTMLAnchorElement) {
        element.removeAttribute('href')
      }
      if (original instanceof HTMLSelectElement && element instanceof HTMLSelectElement) {
        element.selectedIndex = original.selectedIndex
      }
    })
    copy.style.height = '100%'
    host.replaceChildren(copy)
    // Восстанавливаем прокрутку после вставки, когда известны размеры вложенных областей.
    originals.forEach((original, index) => {
      const offset = view?.scroll.get(original)
      if (offset) {
        copies[index]?.scrollTo(offset.left, offset.top)
      }
    })
  }

  return { width: view.width, height: view.height, render }
}
