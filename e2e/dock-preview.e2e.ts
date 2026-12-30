import { expect, test } from './fixtures'

import type { Locator, Page } from '@playwright/test'

const preview = (page: Page) => page.locator('.dock-preview')
const icon = (page: Page, id: string) => page.locator(`nav [data-open="${id}"]`)

async function bounds(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('Элемент не отображается')
  }
  return box
}

// Проверяем отсутствие и после истечения задержки показа.
async function expectNoPreview(page: Page) {
  await expect(preview(page)).toHaveCount(0)
  await page.waitForTimeout(400)
  await expect(preview(page)).toHaveCount(0)
}

test('D1, D4. Фоновый каталог сохраняет прокрутку, фокус и порядок окон', async ({ page }) => {
  const projects = page.locator('[data-id=projects]')
  const content = projects.locator('.content')
  const button = icon(page, 'projects')
  const card = preview(page)
  await button.click()
  const scroll = await content.evaluate((element) => {
    element.scrollTop = 180
    return element.scrollTop
  })
  expect(scroll).toBeGreaterThan(0)
  await icon(page, 'terminal').click()
  const input = page.locator('#cmd')
  await input.fill('whoami')
  const layer = await projects.evaluate((element) => element.style.zIndex)

  await button.hover()

  await expect(card).toHaveCount(1)
  await expect(card.locator('strong')).toHaveText('Проекты')
  await expect(button).not.toHaveAttribute('title')
  await expect(card.locator('.content')).toHaveJSProperty('scrollTop', scroll)
  await expect(card.locator('.card')).toHaveCount(7)
  await expect(card.locator('.viewport')).toHaveJSProperty('inert', true)
  await expect(card).toHaveAttribute('aria-hidden', 'true')
  await expect(input).toBeFocused()
  await expect(projects).toHaveCSS('z-index', layer)
  const source = await bounds(content)
  const copy = await bounds(card.locator('.content'))
  expect(copy.width / copy.height).toBeCloseTo(source.width / source.height, 2)

  await card.hover()
  await page.waitForTimeout(200)
  await card.click()

  await expect(card).toHaveCount(0)
  await expect(projects).toBeFocused()
  await expect(content).toHaveJSProperty('scrollTop', scroll)
  await expect(input).toHaveValue('whoami')
})

test('D2, D4. Свёрнутый терминал возвращается по нажатию миниатюры', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const terminal = page.locator('[data-id=terminal]')
  const button = icon(page, 'terminal')
  const card = preview(page)
  await button.click()
  const input = page.locator('#cmd')
  await input.fill('не отправлено')
  await terminal.getByTitle('Свернуть').click()
  await expect(terminal).toBeHidden()

  await button.hover()

  await expect(card).toContainText('Свёрнуто')
  await expect(card.locator('input')).toHaveValue('не отправлено')
  await expect(card.locator('[id], [data-id]')).toHaveCount(0)
  await expect(terminal).toBeHidden()
  await expect(input).toHaveCount(1)

  await card.click()

  await expect(input).toBeFocused()
  await expect(input).toHaveValue('не отправлено')
  await expect(terminal).toHaveCSS('transform', 'none')
  await expect(card).toHaveCount(0)
})

test('D2. Скрытый каталог сохраняет размеры и прокрутку', async ({ page }) => {
  const button = icon(page, 'projects')
  await button.click()
  const projects = page.locator('[data-id=projects]')
  const content = projects.locator('.content')
  const visible = await bounds(content)
  const copy = preview(page).locator('.content')
  await content.evaluate((element) => {
    element.scrollTop = 120
  })
  await projects.getByTitle('Свернуть').click()

  await button.hover()

  await expect(copy).toHaveJSProperty('scrollTop', 120)
  await expect(copy).toHaveJSProperty('offsetWidth', visible.width)
  await expect(copy).toHaveJSProperty('offsetHeight', visible.height)

  await button.click()

  await expect(content).toHaveJSProperty('scrollTop', 120)
  await expect(preview(page)).toHaveCount(0)
})

test('D3. Быстрый проход, закрытое приложение и ярлык не показывают копию', async ({ page }) => {
  await icon(page, 'home').hover()
  await icon(page, 'projects').hover()

  await expectNoPreview(page)

  await icon(page, 'projects').click()
  await page.locator('aside [data-open=projects]').hover()

  await expectNoPreview(page)

  await icon(page, 'projects').hover()
  await expect(preview(page)).toBeVisible()

  await icon(page, 'terminal').hover()

  await expectNoPreview(page)
})

test('D5. Tab, Escape и Enter оставляют один путь к приложению', async ({ page }) => {
  const projects = icon(page, 'projects')
  await projects.click()
  await icon(page, 'home').focus()

  await page.keyboard.press('Tab')

  await expect(projects).toBeFocused()
  await expect(preview(page)).toContainText('Проекты')

  await page.keyboard.press('Escape')

  await expectNoPreview(page)
  await expect(projects).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(icon(page, 'terminal')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(preview(page)).toBeVisible()

  await page.keyboard.press('Enter')

  await expect(page.locator('[data-id=projects]')).toBeFocused()
  await expect(preview(page)).toHaveCount(0)
})

test('D6. Поиск, смена ширины и привязка отменяют запрос', async ({ page }) => {
  const home = icon(page, 'home')
  await home.hover()

  await page.keyboard.press('Control+k')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')

  await expectNoPreview(page)

  await icon(page, 'projects').click()
  await home.hover()
  await expect(preview(page)).toBeVisible()

  await page.setViewportSize({ width: 1200, height: 800 })

  await expectNoPreview(page)

  await page.locator('aside').press('Shift+F10')
  await page.getByText('Закрепить слева').click()
  await expect(page.locator('.picker')).toBeVisible()

  await home.hover()

  await expectNoPreview(page)

  await page.keyboard.press('Escape')

  await expectNoPreview(page)
})

test('D6. Команды окна при неподвижной мыши над доком снимают просмотр', async ({ page }) => {
  const home = page.locator('[data-id=home]')
  const button = icon(page, 'home')
  await home.getByTitle('Развернуть').focus()
  await button.hover()
  await expect(preview(page)).toBeVisible()

  await page.keyboard.press('Enter')

  await expect(home).toHaveClass(/full/)
  await expectNoPreview(page)

  await page.mouse.move(10, 10)
  await home.getByTitle('Закрыть').focus()
  await button.hover()
  await expect(preview(page)).toBeVisible()

  await page.keyboard.press('Enter')

  await expect(home).toHaveCount(0)
  await expectNoPreview(page)
})

test.describe(() => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('D6. Сдвиг границы закрывает миниатюру и отменяет ожидающий показ', async ({ page }) => {
    await page.locator('aside').press('Shift+F10')
    await page.getByText('Закрепить слева').click()
    const divider = page.getByRole('separator')
    const content = page.locator('[data-id=home] .content')
    const home = icon(page, 'home')
    const copy = preview(page).locator('.content')
    await divider.focus()
    await home.hover()
    await expect(copy).toHaveJSProperty('offsetWidth', 718)

    await page.keyboard.press('ArrowRight')

    await expect(divider).toBeFocused()
    await expect(content).toHaveJSProperty('offsetWidth', 734)
    await expectNoPreview(page)

    await page.mouse.move(10, 10)
    await home.hover()
    await expect(copy).toHaveJSProperty('offsetWidth', 734)
    await page.mouse.move(10, 10)
    await expect(preview(page)).toHaveCount(0)

    await home.hover()
    expect(await preview(page).count()).toBe(0)
    await page.keyboard.press('ArrowLeft')

    await expect(divider).toBeFocused()
    await expect(content).toHaveJSProperty('offsetWidth', 718)
    await expectNoPreview(page)
  })
})

test.describe('Низкий экран с мышью', () => {
  test.use({ hasTouch: false })

  test('D7. При нехватке места значок активирует окно без миниатюры', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 183 })
    const home = icon(page, 'home')
    await icon(page, 'projects').click()
    await expect(page.locator('[data-id=projects]')).toBeFocused()

    await home.hover()

    await expectNoPreview(page)

    await home.click()

    await expect(page.locator('[data-id=home]')).toBeFocused()
    await expect(preview(page)).toHaveCount(0)
  })

  test('D7. Крайние значки, низкий экран и светлая тема', async ({ page }) => {
    await page.setViewportSize({ width: 761, height: 260 })
    await icon(page, 'settings').click()
    await page.getByLabel('Светлые окна').check()
    await expect(page.locator('body')).toHaveClass(/light/)
    const card = preview(page)

    for (const id of ['home', 'settings']) {
      await icon(page, id).hover()

      await expect(card).toBeVisible()
      const box = await bounds(card)
      expect(box.x).toBeGreaterThanOrEqual(12)
      expect(box.x + box.width).toBeLessThanOrEqual(761 - 12)
      expect(box.y).toBeGreaterThanOrEqual(12)
      expect(box.y + box.height).toBeLessThanOrEqual((await bounds(page.locator('nav'))).y - 12)
      await expect(card).toHaveCSS('background-color', 'rgb(226, 238, 232)')
      expect(await card.evaluate((element) => element.getAnimations().length)).toBe(0)
    }
  })
})

test('D8. На сенсорном и узком экране достаточно одного нажатия', async ({ page }) => {
  const button = icon(page, 'projects')
  const projects = page.locator('[data-id=projects]')

  await button.tap()

  await expect(projects).toBeFocused()
  await expectNoPreview(page)

  await projects.getByTitle('Свернуть').tap()
  await button.tap()

  await expect(projects).toBeFocused()
  await expectNoPreview(page)

  await page.setViewportSize({ width: 760, height: 800 })
  await button.hover()

  await expectNoPreview(page)

  await icon(page, 'home').tap()

  await expect(page.locator('[data-id=home]')).toBeFocused()
})
