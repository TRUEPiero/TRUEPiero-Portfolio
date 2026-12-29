import { expect, test, waitForDesktop } from './fixtures'

import type { Locator, Page } from '@playwright/test'

const phone = { width: 320, height: 568 }
const landscape = { width: 844, height: 390 }
const icon = (page: Page, id: string) => page.locator(`nav [data-open="${id}"]`)
const handle = (page: Page) => page.getByRole('button', { name: 'Открытые окна' })

test.use({ viewport: phone, hasTouch: true })

async function bounds(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('Элемент не отображается')
  }
  return box
}

async function directEntry(page: Page, hash: string) {
  await page.goto('about:blank')
  await page.goto('./' + hash)
  await waitForDesktop(page)
}

test('M1, M2. Семь значков открывают по одному окну в одно касание', async ({ page }) => {
  const buttons = page.locator('nav button')
  await expect(buttons).toHaveCount(7)

  for (const button of await buttons.all()) {
    const id = await button.getAttribute('data-open')
    const box = await bounds(button)
    expect(box.width).toBeGreaterThanOrEqual(40)
    expect(box.height).toBeGreaterThanOrEqual(40)
    await expect(button).toBeInViewport({ ratio: 1 })

    await button.tap()

    const frame = page.locator(`[data-id="${id}"]`)
    await expect(frame).toBeVisible()
    await expect(page.locator('#windows section:visible')).toHaveCount(1)
    await expect(page.locator('#windows section:not([inert])')).toHaveCount(1)
    expect(await bounds(frame)).toEqual(await bounds(page.locator('#windows')))
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', phone.width)
    await expect(page.locator('.dock-preview')).toHaveCount(0)
  }
})

test('M1, M4. Поворот сохраняет ввод и настольную геометрию', async ({ page }) => {
  const saved = '[88,99,640,400]'
  await page.evaluate((value) => localStorage.setItem('winhome', value), saved)
  const home = page.locator('[data-id=home]')
  await icon(page, 'terminal').tap()
  const input = page.locator('#cmd')
  await input.fill('status')

  for (const viewport of [{ width: 390, height: 844 }, landscape]) {
    await page.setViewportSize(viewport)

    await expect(home).toBeHidden()
    await expect(home).toHaveJSProperty('inert', true)
    await expect(input).toHaveValue('status')
    await expect(input).toBeFocused()
    await expect(handle(page)).toBeVisible()
    await expect(page.locator('.maximize')).toHaveCount(0)
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', viewport.width)
    await expect(page.locator('nav')).toBeInViewport({ ratio: 1 })
  }

  await page.setViewportSize({ width: 1200, height: 800 })

  await expect(handle(page)).toHaveCount(0)
  await expect(home).toHaveJSProperty('inert', false)
  await expect.poll(() => bounds(home)).toEqual({ x: 88, y: 147, width: 640, height: 400 })
  expect(await page.evaluate(() => localStorage.winhome)).toBe(saved)

  await icon(page, 'home').hover()

  await expect(page.locator('.dock-preview')).toBeVisible()

  await page.locator('aside').press('Shift+F10')
  await page.getByText('Закрепить справа').click()

  await expect(page.locator('.picker')).toBeVisible()
})

test('M2. Список возвращает свёрнутое окно, Escape и касание снаружи сохраняют фокус', async ({
  page,
}) => {
  const list = page.getByRole('dialog', { name: 'Открытые окна' })
  await icon(page, 'terminal').tap()
  await page.locator('#cmd').fill('history')
  await page.locator('[data-id=terminal] [title=Свернуть]').tap()

  await handle(page).tap()

  await expect(list.getByRole('button')).toHaveCount(2)
  await expect(list.getByRole('button').first()).toBeFocused()
  await expect(list.getByText('Свёрнуто')).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(list).toBeHidden()
  await expect(handle(page)).toBeFocused()

  await handle(page).press('Enter')
  await list.getByRole('button', { name: /Терминал/ }).tap()

  await expect(list).toBeHidden()
  await expect(page.locator('#cmd')).toHaveValue('history')
  await expect(page.locator('#cmd')).toBeFocused()
  await expect(page.locator('[data-id=terminal]')).toHaveCount(1)

  await handle(page).tap()
  await icon(page, 'projects').tap()

  await expect(list).toBeHidden()
  await expect(page.locator('[data-id=projects]')).toBeFocused()
})

test('M2. Escape после Ctrl+K из списка окон возвращает фокус на ручку', async ({ page }) => {
  const list = page.getByRole('dialog', { name: 'Открытые окна' })
  const search = page.getByRole('dialog', { name: 'Поиск приложений' })
  await handle(page).tap()
  await expect(list.getByRole('button').first()).toBeFocused()

  await page.keyboard.press('Control+k')

  await expect(list).toBeHidden()
  await expect(search.getByRole('textbox')).toBeFocused()

  await page.keyboard.press('Escape')

  await expect(search).toBeHidden()
  await expect(handle(page)).toBeFocused()
  await expect(handle(page)).toHaveAttribute('aria-expanded', 'false')
})

test('M2. Свайп прокручивает содержимое, а на ручке открывает список', async ({ page }) => {
  const session = await page.context().newCDPSession(page)
  const list = page.getByRole('dialog', { name: 'Открытые окна' })
  const content = page.locator('[data-id=home] .content')
  async function swipe(y: number) {
    const x = phone.width / 2
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (const distance of [30, 60, 100]) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y - distance }],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  await swipe(370)

  await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await expect(list).toBeHidden()

  const grip = await bounds(handle(page))
  await swipe(grip.y + grip.height / 2)

  await expect(list).toBeVisible()
  await expect(list.getByRole('button', { name: 'Профиль' })).toBeFocused()
})

test('M3. Поиск и терминал остаются над клавиатурой без потери текста', async ({ page }) => {
  const portrait = { width: 390, height: 844 }
  await page.setViewportSize(portrait)
  const keyboardTop = 264
  const workspace = page.locator('#windows')
  const original = await bounds(workspace)

  async function resize(height: number, offsetTop = 0, scale = 1) {
    await page.evaluate(
      (values) => {
        const viewport = window.visualViewport!
        for (const [key, value] of Object.entries(values)) {
          Object.defineProperty(viewport, key, { configurable: true, value })
        }
        viewport.dispatchEvent(new Event('resize'))
      },
      { height, offsetTop, scale },
    )
  }

  const input = page.locator('#cmd')
  const search = page.getByRole('dialog').getByRole('textbox')
  await icon(page, 'terminal').tap()
  await input.fill('help')
  await input.press('Enter')

  for (const [field, value] of [
    [input, 'pwd'],
    [search, 'про'],
  ] as const) {
    if (field === search) {
      await page.locator('.search-trigger').tap()
    }
    await field.fill(value.slice(0, -1))

    await resize(keyboardTop)

    await expect
      .poll(async () => {
        const box = await bounds(field)
        return box.y + box.height
      })
      .toBeLessThanOrEqual(keyboardTop)
    await expect(field).toBeFocused()
    await expect(field).toBeInViewport({ ratio: 1 })

    const offsetTop = 120
    const height = 320
    await resize(height, offsetTop)
    await page.keyboard.insertText(value.slice(-1))

    await expect.poll(() => bounds(workspace)).toEqual({ ...original, y: offsetTop, height })
    const box = await bounds(field)
    expect(box.y).toBeGreaterThanOrEqual(offsetTop)
    expect(box.y + box.height).toBeLessThanOrEqual(offsetTop + height)
    await expect(field).toBeFocused()
    await expect(field).toHaveValue(value)

    if (field === input) {
      await resize(440, 10, 1.5)

      await expect.poll(() => bounds(workspace)).toEqual(original)
    }

    await resize(portrait.height)

    await expect.poll(() => bounds(workspace)).toEqual(original)
    await expect(field).toHaveValue(value)
  }

  await page.keyboard.press('Escape')
  await icon(page, 'terminal').tap()

  await expect(input).toHaveValue('pwd')
  await expect(input).toBeFocused()
  await expect(page.locator('nav')).toBeInViewport({ ratio: 1 })
})

async function pauseMotion(frame: Locator) {
  await frame.evaluate((element) => {
    const animate = element.animate.bind(element)
    element.animate = (frames, options) => {
      const animation = animate(frames, options)
      animation.pause()
      return animation
    }
  })
}

test('M4. Последнее окно видно до конца закрытия, но оно уже недоступно для ввода', async ({
  page,
}) => {
  const home = page.locator('[data-id=home]')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await pauseMotion(home)

  await home.getByRole('button', { name: 'Закрыть', exact: true }).tap()

  await expect(icon(page, 'home')).toBeFocused()
  await expect(home).toHaveJSProperty('inert', true)
  await expect(home).toHaveCSS('pointer-events', 'none')
  const opacity = await home.evaluate((element) => {
    const [animation] = element.getAnimations()
    const duration = animation.effect?.getComputedTiming().duration
    if (typeof duration !== 'number') {
      throw new Error('Нет длительности закрытия')
    }
    animation.currentTime = duration / 2
    return Number(getComputedStyle(element).opacity)
  })
  expect(opacity).toBeGreaterThan(0)
  expect(opacity).toBeLessThan(1)
  await expect(home).toBeVisible()

  await home.evaluate((element) => element.getAnimations()[0].finish())

  await expect(home).toHaveCount(0)
  await expect(icon(page, 'home')).toBeFocused()
})

test('M4. Переход к открытому окну отключается при уменьшении движения', async ({ page }) => {
  await icon(page, 'projects').tap()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const home = page.locator('[data-id=home]')
  await pauseMotion(home)

  await icon(page, 'home').tap()

  await expect(home).toBeFocused()
  await expect(page.locator('[data-id=projects]')).toBeHidden()
  await expect(home).not.toHaveCSS('transform', 'none')
  expect(await home.evaluate((el) => el.getAnimations().length)).toBe(1)

  await page.emulateMedia({ reducedMotion: 'reduce' })

  await expect(home).toHaveCSS('transform', 'none')

  await icon(page, 'projects').tap()
  await icon(page, 'home').tap()

  await expect(home).toBeFocused()
  expect(await home.evaluate((el) => el.getAnimations().length)).toBe(0)
})

test('M5. Начало маршрута видно сразу, девять сервисов доступны по вертикали', async ({ page }) => {
  await directEntry(page, '#lab')
  const diagram = page.locator('.diagram.compact')
  const nodes = diagram.getByRole('button')
  await expect(nodes).toHaveCount(9)
  await page.getByRole('button', { name: 'Пауза' }).tap()

  await page.locator('#send').tap()

  const progress = page.locator('.explanation')
  await expect(progress).toContainText('Браузер → CDN')
  await expect(progress).toBeInViewport({ ratio: 1 })
  await expect(nodes.first()).toBeInViewport({ ratio: 1 })
  await expect(nodes.nth(1)).toBeInViewport({ ratio: 1 })
  await expect(diagram.locator('.packet')).toBeHidden()
  const rows = await nodes.evaluateAll((items) => items.map((el) => el.getBoundingClientRect().y))
  expect(rows[0]).toBe(rows[1])
  expect(rows[2]).toBeGreaterThan(rows[0])

  await page.getByRole('button', { name: /Шаг →/ }).tap()

  await expect(progress).not.toContainText('Браузер → CDN')
  await expect(page.getByRole('button', { name: 'Продолжить' })).toBeVisible()
  for (const node of await nodes.all()) {
    await node.tap()

    await expect(node).toHaveAttribute('aria-pressed', 'true')
    await expect(node).toBeInViewport({ ratio: 1 })
    const size = await node
      .locator('text')
      .nth(1)
      .evaluate((text) => {
        const scale = (text as SVGTextElement).getScreenCTM()!.a
        return scale * parseFloat(getComputedStyle(text).fontSize)
      })
    expect(size).toBeGreaterThanOrEqual(11)
  }
  const containers = page.locator('[data-id=lab] .content, .diagram-scroll')
  for (const container of await containers.all()) {
    expect(await container.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
})

test('M5. Повторный выбор с клавиатуры возвращает узел целиком с запасом', async ({ page }) => {
  await directEntry(page, '#lab')
  const node = page.locator('.diagram.compact [role=button]').filter({ hasText: 'Nginx' })
  const content = page.locator('[data-id=lab] .content')
  await node.tap()
  await expect(node).toHaveAttribute('aria-pressed', 'true')
  await node.focus()
  await expect(node).toBeInViewport({ ratio: 1 })

  for (const key of ['Enter', 'Space']) {
    const top = (await bounds(content)).y
    const offset = (await bounds(node)).y - top
    await content.evaluate((element, distance) => element.scrollBy(0, distance + 6), offset)
    await expect(node).not.toBeInViewport({ ratio: 1 })

    await page.keyboard.press(key)

    await expect(node).toBeFocused()
    await expect(node).toBeInViewport({ ratio: 1 })
    expect((await bounds(node)).y - top).toBeGreaterThanOrEqual(4)
  }
})

for (const viewport of [{ width: 667, height: 375 }, landscape]) {
  test(`M5. Отправка, прогресс и начало маршрута вместе на ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await directEntry(page, '#lab')
    const content = page.locator('[data-id=lab] .content')
    const nodes = content.locator('.diagram.compact').getByRole('button')
    await expect(nodes).toHaveCount(9)
    await page.getByRole('button', { name: 'Пауза' }).tap()
    const send = content.locator('#send')

    await send.tap()

    const progress = content.locator('.explanation')
    await expect(progress).toContainText('Браузер → CDN')
    for (const item of [send, progress, nodes.first(), nodes.nth(1)]) {
      await expect(item).toBeInViewport({ ratio: 1 })
    }
    await expect(content).toHaveJSProperty('scrollTop', 0)
    expect(await content.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  })
}

test('M6. Терминал, DevLab и монитор используют одну сессию', async ({ page }) => {
  await icon(page, 'lab').tap()
  await page.getByRole('button', { name: 'Пауза' }).tap()
  await icon(page, 'terminal').tap()
  const command = page.locator('#cmd')

  await command.fill('curl /api/about')
  await command.press('Enter')

  await expect(page.locator('#history')).toContainText('#1 Пауза')

  await icon(page, 'lab').tap()

  await expect(page.locator('.explanation')).toContainText('#1 GET /api/about')
  await expect(page.locator('#send')).toBeDisabled()

  await page.getByLabel('Скорость').selectOption({ label: '×10' })
  await page.getByRole('button', { name: 'Продолжить' }).tap()
  await icon(page, 'monitor').tap()

  const total = page.locator('[data-id=monitor] .card').filter({ hasText: 'Ответов всего' })
  await expect(total.locator('h2')).toHaveText('1')

  await icon(page, 'terminal').tap()

  await expect(page.locator('#history')).toContainText('#1 200 OK')

  await page.locator('.search-trigger').tap()
  await page.getByRole('dialog').getByRole('button', { name: 'Проекты' }).tap()

  await expect(page.locator('[data-id=projects]')).toBeFocused()

  await icon(page, 'lab').tap()

  await expect(page.locator('.explanation')).toContainText('200 OK')

  await directEntry(page, '#classic')

  await expect(page.locator('#classic')).toBeVisible()
  await expect(page.locator('#desk')).toBeHidden()
  await expect(page.locator('html')).toHaveJSProperty('scrollWidth', phone.width)
})
