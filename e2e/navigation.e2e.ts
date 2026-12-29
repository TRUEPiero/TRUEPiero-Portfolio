import { test, expect } from './fixtures'

test.use({ viewport: { width: 320, height: 800 } })

for (const action of ['кнопка', 'Escape']) {
  test(`Пустой поиск остаётся открытым, ${action} возвращает фокус`, async ({ page }) => {
    const search = page.getByRole('button', { name: /^Поиск/ })
    await search.tap()
    const dialog = page.getByRole('dialog', { name: 'Поиск приложений' })
    const input = dialog.getByRole('textbox', { name: 'Поиск' })
    await expect(input).toBeFocused()
    await input.fill('zzz')
    await input.press('Enter')
    await expect(dialog.getByRole('status')).toHaveText('Ничего не найдено')
    await expect(dialog).toBeVisible()

    if (action === 'Escape') {
      await page.keyboard.press('Escape')
    } else {
      await dialog.getByRole('button', { name: 'Закрыть поиск' }).tap()
    }
    await expect(dialog).toBeHidden()
    await expect(search).toBeFocused()
  })
}

test('Ctrl+K и Enter переводят фокус в командную строку терминала', async ({ page }) => {
  await page.keyboard.press('Control+k')
  const input = page.getByRole('dialog').getByRole('textbox')
  await input.fill('терм')
  await input.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('textbox', { name: 'Команда' })).toBeFocused()
})

test('Касание результата поиска открывает окно и переводит в него фокус', async ({ page }) => {
  await page.getByRole('button', { name: /^Поиск/ }).tap()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Проекты' }).tap()
  await expect(dialog).toBeHidden()
  await expect(page.locator('[data-id="projects"]')).toBeFocused()
})

test('Tab обходит только активное окно и элементы оболочки', async ({ page }) => {
  await page.locator('nav [data-open="terminal"]').tap()
  await page.locator('nav [data-open="projects"]').tap()
  const projects = page.locator('[data-id="projects"]')
  await expect(projects).toBeFocused()
  for (const name of ['Свернуть', 'Закрыть']) {
    await page.keyboard.press('Tab')
    const control = projects.getByRole('button', { name, exact: true })
    await expect(control).toBeFocused()
    await expect(control).toHaveCSS('outline-style', 'solid')
  }
  const background = page.locator('#windows section:not([data-id="projects"]):focus-within')
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab')
    await expect(background).toHaveCount(0)
  }
})

test('Сворачивание и закрытие возвращают фокус в предыдущее окно или панель', async ({ page }) => {
  await page.locator('nav [data-open="terminal"]').tap()
  await page.locator('nav [data-open="projects"]').tap()
  await page.locator('[data-id="projects"]').getByRole('button', { name: 'Свернуть' }).tap()
  await expect(page.locator('#cmd')).toBeFocused()
  await page.locator('[data-id="terminal"]').getByRole('button', { name: 'Закрыть' }).tap()
  const home = page.locator('[data-id="home"]')
  await expect(home).toBeFocused()
  await home.getByRole('button', { name: 'Закрыть', exact: true }).tap()
  await expect(page.locator('nav [data-open="home"]')).toBeFocused()
})

for (const width of [320, 375, 430, 760, 761, 1280]) {
  test(`Заголовок и кнопки окна при ширине ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    if (width === 761) {
      await page.evaluate(() => localStorage.setItem('winsettings', '[0,0,360,300]'))
    }
    await page.locator('nav [data-open="settings"]').tap()
    const title = page.locator('[data-id="settings"] .title')
    if (width === 761) {
      await expect(page.locator('[data-id="settings"]')).toHaveCSS('width', '360px')
    }
    const controls = title.getByRole('button')
    await expect(controls).toHaveCount(width <= 760 ? 2 : 3)
    await expect(title).toContainText('Настройки')
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', width)
    const gap = await title.evaluate((element) => {
      const text = document.createRange()
      text.selectNodeContents(element.lastChild!)
      const buttons = element.querySelector('.controls')!.getBoundingClientRect()
      const label = text.getBoundingClientRect()
      return Math.max(label.left - buttons.right, buttons.left - label.right)
    })
    expect(gap).toBeGreaterThan(0)
    if (width > 760) {
      return
    }

    for (const [name, symbol] of [
      ['Закрыть', '×'],
      ['Свернуть', '−'],
    ] as const) {
      const button = title.getByRole('button', { name })
      await expect(button).toHaveText(symbol)
      await expect(button).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)')
      const box = await button.boundingBox()
      expect(box?.width).toBeGreaterThanOrEqual(40)
      expect(box?.height).toBeGreaterThanOrEqual(40)
    }
  })
}

test('При сужении окна фокус переходит с «Развернуть» на «Свернуть»', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.locator('nav [data-open="settings"]').tap()
  const settings = page.locator('[data-id="settings"]')
  const maximize = settings.getByRole('button', { name: 'Развернуть' })
  await maximize.focus()
  await expect(maximize).toBeFocused()
  await page.setViewportSize({ width: 760, height: 800 })
  await expect(maximize).toBeHidden()
  await expect(settings.getByRole('button', { name: 'Свернуть' })).toBeFocused()
})

test('На большом экране фоновые окна снова доступны мышью и клавиатурой', async ({ page }) => {
  await page.locator('nav [data-open="lab"]').tap()
  await page.locator('nav [data-open="settings"]').tap()
  const lab = page.locator('[data-id="lab"]')
  await expect(lab).toHaveJSProperty('inert', true)
  await page.setViewportSize({ width: 1280, height: 950 })
  await expect(lab).toHaveJSProperty('inert', false)
  await lab.getByRole('button', { name: 'Развернуть' }).click()
  await expect(lab.getByRole('button', { name: 'Восстановить размер' })).toBeFocused()
  await page.locator('nav [data-open="home"]').focus()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Сбросить расположение окон' })).toBeFocused()
})

test.describe('Схема DevLab при ширине 320 px', () => {
  test.beforeEach(async ({ page }) => {
    await page.locator('nav [data-open="lab"]').tap()
    await expect(page.locator('.diagram.compact')).toBeVisible()
  })

  test('Все статусы читаемы, прокрутка ограничена схемой', async ({ page }) => {
    const statuses = page.locator('.diagram [role="button"] text:nth-of-type(2)')
    await expect(statuses).toHaveCount(9)
    const sizes = await statuses.evaluateAll((labels) =>
      labels.map((label) => {
        const scale = (label as SVGTextElement).getScreenCTM()!.a
        return scale * parseFloat(getComputedStyle(label).fontSize)
      }),
    )
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(11)
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
    const content = page.locator('[data-id="lab"] .content')
    expect(await content.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  })

  test('Enter и пробел выбирают сервисы, касание достигает крайних узлов', async ({ page }) => {
    const nodes = page.getByRole('group', { name: 'Сервисы DevLab' }).getByRole('button')
    await expect(nodes).toHaveCount(9)
    for (let i = 0; i < 9; i++) {
      const node = nodes.nth(i)
      await node.press(i % 2 ? 'Enter' : 'Space')
      await expect(node).toHaveAttribute('aria-pressed', 'true')
    }
    for (const node of [nodes.first(), nodes.last()]) {
      await node.tap()
      await expect(node).toHaveAttribute('aria-pressed', 'true')
    }
  })

  test('Уменьшение движения скрывает маркер и сохраняет подсветку маршрута', async ({ page }) => {
    // Фиксируем первый переход, чтобы сравнить оба режима на одном участке пути.
    await page.getByRole('button', { name: 'Пауза' }).tap()
    await page.locator('#send').tap()
    const marker = page.locator('.diagram .packet')
    await expect(marker).toBeAttached()
    await expect(marker).toBeHidden()
    const route = page.locator('.diagram path[stroke-width="4"]')
    await expect(route).toHaveCSS('visibility', 'visible')
    await expect(route).not.toHaveCSS('stroke', 'none')
    const length = await route.evaluate((path) => (path as SVGPathElement).getTotalLength())
    expect(length).toBeGreaterThan(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(marker).toBeVisible()
  })
})
