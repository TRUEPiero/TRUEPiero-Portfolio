import { expect, test, waitForDesktop } from './fixtures'

import type { Page } from '@playwright/test'

function picker(page: Page) {
  return page.getByRole('group', { name: 'Выберите второе окно' })
}

async function pin(page: Page, side = 'слева') {
  await page.locator('aside').press('Shift+F10')
  const menu = page.locator('.desktop-menu')
  await expect(menu.getByText('Настройки')).toBeFocused()
  await menu.getByText('Закрепить ' + side).press('Enter')
}

async function startResize(page: Page) {
  const divider = page.getByRole('separator', { name: 'Ширина закреплённых окон' })
  await divider.hover()
  await page.mouse.down()
  await page.mouse.move(500, 140)
}

test('Привязка мышью предлагает свёрнутый терминал с прежним вводом', async ({ page }) => {
  await page.locator('nav [data-open=terminal]').click()
  const terminal = page.locator('[data-id=terminal]')
  await terminal.locator('#cmd').fill('whoami')
  await terminal.getByRole('button', { name: 'Свернуть' }).click()
  const home = page.locator('[data-id=home]')
  await home.locator('.title').hover({ position: { x: 220, y: 22 } })
  await page.mouse.down()
  await page.mouse.move(1, 200)
  await expect(page.locator('[data-snap=left]')).toBeVisible()
  await page.mouse.up()
  const panel = picker(page)
  await expect(panel.getByRole('button')).toHaveText(['Терминал'])
  await expect(panel.getByText('Терминал')).toBeFocused()
  await panel.getByText('Терминал').press('Enter')
  await expect(panel).toHaveCount(0)
  await expect(terminal.locator('#cmd')).toHaveValue('whoami')
  await expect(terminal.locator('#cmd')).toBeFocused()
  await startResize(page)
  await expect(home).toHaveCSS('width', '500px')
  await expect(terminal).toHaveCSS('left', '500px')
  await expect(terminal).toHaveCSS('width', '940px')
  expect(await page.evaluate(() => localStorage.winhome)).toBe('[0,0,720,804]')
  await page.mouse.up()
  expect(await page.evaluate(() => localStorage.winhome)).toBe('[0,0,500,804]')
  expect(await page.evaluate(() => localStorage.winterminal)).toBe('[500,0,940,804]')
  await terminal.getByRole('button', { name: 'Закрыть' }).click()
  await page.getByRole('separator').press('ArrowRight')
  await expect(home).toHaveCSS('width', '516px')
})

test('Одиночное окно справа, отмена и мобильный режим', async ({ page }) => {
  await page.setViewportSize({ width: 761, height: 800 })
  await pin(page, 'справа')
  const home = page.locator('[data-id=home]')
  const divider = page.getByRole('separator')
  await expect(picker(page)).toHaveCount(0)
  await expect(home).toHaveCSS('width', '380px')
  await divider.press('ArrowLeft')
  await expect(home).toHaveCSS('left', '365px')
  const saved = '[365,0,396,654]'
  await startResize(page)
  await expect(home).toHaveCSS('width', '360px')
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(home).toHaveCSS('width', '396px')
  await startResize(page)
  await page.setViewportSize({ width: 760, height: 800 })
  await page.mouse.up()
  await expect(divider).toHaveCount(0)
  await expect(home).toBeFocused()
  expect(await page.evaluate(() => localStorage.winhome)).toBe(saved)
  await page.setViewportSize({ width: 761, height: 800 })
  await expect(home).toHaveCSS('width', '396px')
  await expect(divider).toHaveAttribute('aria-valuenow', '365')
})

test('Пара сохраняет границу после возврата с мобильной ширины', async ({ page }) => {
  const desktop = { width: 1441, height: 900 }
  await page.setViewportSize(desktop)
  await page.locator('nav [data-open=projects]').click()
  await pin(page)
  const panel = picker(page)
  const candidate = panel.getByText('Профиль')
  await expect(candidate).toBeFocused()
  const card = await candidate.boundingBox()
  const bounds = await panel.boundingBox()
  if (!card || !bounds) {
    throw new Error('Не видна карточка выбора окна')
  }
  expect(card.width).toBeLessThanOrEqual(180)
  const centerTolerance = 0.08
  const centerX = (card.x + card.width / 2 - bounds.x) / bounds.width
  const centerY = (card.y + card.height / 2 - bounds.y) / bounds.height
  expect(Math.abs(centerX - 0.5)).toBeLessThan(centerTolerance)
  expect(Math.abs(centerY - 0.5)).toBeLessThan(centerTolerance)
  await page.keyboard.press('Enter')
  const divider = page.getByRole('separator')
  const home = page.locator('[data-id=home]')
  const projects = page.locator('[data-id=projects]')
  await divider.hover()
  await page.mouse.down()
  await page.mouse.move(860, 300)
  await page.mouse.up()
  await expect(divider).toHaveAttribute('aria-valuenow', '860')
  const stored = () => page.evaluate(() => [localStorage.winprojects, localStorage.winhome])
  const saved = await stored()
  expect(saved).toEqual(['[0,0,860,754]', '[860,0,581,754]'])

  await page.setViewportSize({ width: 390, height: 900 })
  await expect(divider).toHaveCount(0)
  await expect(home).toBeFocused()
  expect(await stored()).toEqual(saved)
  await page.setViewportSize(desktop)
  await expect(divider).toHaveAttribute('aria-valuenow', '860')
  await expect(home).toBeFocused()
  await expect(projects).toHaveCSS('width', '860px')
  await expect(home).toHaveCSS('left', '860px')
  await expect(home).toHaveCSS('width', '581px')
  await expect(panel).toHaveCount(0)
  expect(await stored()).toEqual(saved)
})

test('Tab достигает разделителя поверх настроек и выходит на панель', async ({ page }) => {
  await page.setViewportSize({ width: 1441, height: 900 })
  await page.locator('nav [data-open=settings]').click()
  await page.locator('nav [data-open=projects]').click()
  await pin(page)
  await picker(page).getByText('Профиль').click()
  await expect(page.locator('[data-id=home]')).toBeFocused()

  const divider = page.getByRole('separator')
  const maxTabs = 80
  let visitedSettings = false
  for (let step = 0; step < maxTabs; step++) {
    await page.keyboard.press('Tab')
    if (await page.locator('[data-id=settings]:focus-within').count()) {
      visitedSettings = true
    }
    if (await divider.evaluate((element) => element === document.activeElement)) {
      break
    }
  }
  expect(visitedSettings).toBe(true)
  await expect(divider).toBeFocused()
  const onTop = () =>
    divider.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return document.elementFromPoint(x + width / 2, y + height / 2) === element
    })
  await expect.poll(onTop).toBe(true)
  await page.keyboard.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', '737')
  await expect(page.locator('[data-id=projects]')).toHaveCSS('width', '737px')
  await expect(page.locator('[data-id=home]')).toHaveCSS('left', '737px')
  await page.keyboard.press('Tab')
  await expect(page.locator('nav button').first()).toBeFocused()
  await expect.poll(onTop).toBe(false)
})

test('Недавние окна, сворачивание и отделение соседа за заголовок', async ({ page }) => {
  await page.locator('nav [data-open=projects]').click()
  await page.locator('nav [data-open=files]').click()
  await pin(page)
  const panel = picker(page)
  await expect(panel.getByRole('button')).toHaveText(['Проекты', 'Профиль'])
  const card = await panel.getByText('Проекты').boundingBox()
  if (!card) {
    throw new Error('Не видна карточка проектов')
  }
  await page.mouse.click(Math.ceil(card.x), card.y + card.height / 2)
  const files = page.locator('[data-id=files]')
  const projects = page.locator('[data-id=projects]')
  const divider = page.getByRole('separator')
  await projects.getByRole('button', { name: 'Свернуть' }).click()
  await divider.press('ArrowLeft')
  await expect(files).toHaveCSS('width', '704px')
  await pin(page)
  await panel.getByText('Проекты').click()
  const start = await projects.boundingBox()
  if (!start) {
    throw new Error('Окно проектов не отображается')
  }
  const expectedLeft = `${start.x - 120}px`
  await page.mouse.move(start.x + 200, start.y + 20)
  await page.mouse.down()
  await page.mouse.move(start.x + 80, 200, { steps: 4 })
  await page.mouse.up()
  await expect(projects).toHaveCSS('left', expectedLeft)
  await files.locator('.title').click({ position: { x: 120, y: 20 } })
  await divider.press('ArrowRight')
  await expect(files).toHaveCSS('width', '736px')
  await expect(projects).toHaveCSS('left', expectedLeft)
  await files.locator('.title').dblclick()
  await expect(files).toHaveClass(/full/)
  await expect(divider).toHaveCount(0)
  await files.locator('.maximize').click()
  await expect(files).toHaveCSS('width', '736px')
})

test('Отказ от выбора и фокус при переходе на узкий экран', async ({ page }) => {
  await page.locator('nav [data-open=projects]').click()
  const projects = page.locator('[data-id=projects]')
  const panel = picker(page)
  await pin(page)
  await expect(panel.getByText('Профиль')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(projects).toBeFocused()
  await pin(page)
  await panel.getByRole('heading').click()
  await expect(panel).toHaveCount(0)
  await expect(projects).toBeFocused()
  await pin(page)
  const divider = page.getByRole('separator')
  await divider.click()
  await expect(panel).toHaveCount(0)
  await expect(divider).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(projects).toHaveCSS('width', '736px')
  await pin(page)
  await projects.getByRole('searchbox').click()
  await expect(panel).toHaveCount(0)
  await expect(projects.getByRole('searchbox')).toBeFocused()
  await pin(page)
  await page.locator('.search-trigger').click()
  await expect(panel).toHaveCount(0)
  await expect(page.locator('dialog input')).toBeFocused()
  await page.keyboard.press('Escape')
  await pin(page)
  await expect(panel.getByText('Профиль')).toBeFocused()
  await page.setViewportSize({ width: 760, height: 800 })
  await expect(panel).toHaveCount(0)
  await expect(projects).toBeFocused()
})

for (const light of ['0', '1']) {
  test('Выбор поверх обоев и возврат окон, светлая тема ' + light, async ({ page }) => {
    await page.evaluate((value) => localStorage.setItem('light', value), light)
    await page.reload()
    await waitForDesktop(page)
    await expect(page.locator('body.light')).toHaveCount(Number(light))
    const wallpaper = page.locator('canvas')
    const original = await wallpaper.elementHandle()
    const home = page.locator('[data-id=home]')
    const shortcuts = page.locator('aside')
    const initial = await home.boundingBox()
    await page.locator('nav [data-open=settings]').click()
    const settings = page.locator('[data-id=settings]')
    await page.locator('nav [data-open=projects]').click()
    await pin(page)
    const panel = picker(page)
    await expect(panel.getByText('Настройки')).toBeFocused()
    await expect(panel).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(panel).toHaveCSS('background-image', 'none')
    await expect(panel).toHaveCSS('backdrop-filter', 'none')
    await expect(panel).toHaveCSS('border-top-width', '0px')
    await expect(wallpaper).toBeVisible()
    expect(await wallpaper.evaluate((canvas, before) => canvas === before, original)).toBe(true)
    await expect(page.locator('[data-id=projects]')).toBeVisible()
    await expect(page.locator('nav [data-open=home]')).toBeEnabled()
    for (const target of [home, settings, shortcuts]) {
      await expect(target).toHaveCSS('visibility', 'hidden')
      await expect(target).toHaveJSProperty('inert', true)
    }

    await panel.click({ position: { x: 30, y: 30 } })
    await expect(panel).toHaveCount(0)
    await expect(page.locator('[data-id=projects]')).toBeFocused()
    for (const target of [home, settings, shortcuts]) {
      await expect(target).toBeVisible()
      await expect(target).toHaveJSProperty('inert', false)
    }
    expect(await home.boundingBox()).toEqual(initial)
    await pin(page)
    // Центр ряда из двух карточек находится в промежутке между ними.
    await expect(panel.getByRole('button')).toHaveCount(2)
    await panel.locator('.options').click()
    await expect(panel).toHaveCount(0)
    await expect(page.locator('[data-id=projects]')).toBeFocused()
    await pin(page)
    await panel.getByText('Профиль').locator('svg').click()
    await expect(home).toBeFocused()
    await expect(settings).toBeVisible()
    await expect(shortcuts).toBeVisible()

    await pin(page)
    await expect(settings).toBeHidden()
    await page.locator('nav [data-open=settings]').click()
    await expect(panel).toHaveCount(0)
    await expect(settings).toBeFocused()
    await expect(shortcuts).toHaveJSProperty('inert', false)
  })

  test.describe('Низкий экран с мышью', () => {
    test.use({ hasTouch: false })

    test('Низкое окно и запрет записи, светлая тема ' + light, async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 260 })
      await page.evaluate((value) => localStorage.setItem('light', value), light)
      await page.reload()
      await waitForDesktop(page)
      await page.evaluate(() => {
        Storage.prototype.setItem = () => {
          throw new DOMException('Запись запрещена', 'SecurityError')
        }
      })
      await page.locator('nav [data-open=projects]').click()
      await page.locator('nav [data-open=files]').click()
      await page.locator('nav [data-open=settings]').click()
      await pin(page, 'справа')
      const panel = picker(page)
      await expect(panel).toHaveCSS('height', '114px')
      await panel.getByText('Профиль').scrollIntoViewIfNeeded()
      await expect(panel.getByText('Профиль')).toBeInViewport()
      expect(await panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
      await panel.getByText('Профиль').click()
      const home = page.locator('[data-id=home]')
      await expect(home).toBeFocused()
      await expect(home).toHaveCSS('width', '400px')
      await page.getByRole('separator').press('ArrowRight')
      await expect(home).toHaveCSS('width', '416px')
      await expect(page.locator('[data-id=settings]')).toHaveCSS('left', '416px')
      expect(await page.evaluate(() => localStorage.getItem('winhome'))).toBeNull()
    })
  })
}
