import { expect, test, waitForDesktop } from './fixtures'

test('Ярлык перемещается без запуска и возвращается через меню', async ({ page }) => {
  const icon = page.locator('aside [data-open=projects]')
  const position = () => icon.evaluate((el) => el.getBoundingClientRect().y)
  const start = await position()
  await icon.hover()
  await page.mouse.down()
  await page.mouse.move(60, 520, { steps: 8 })
  await page.mouse.up()
  await expect(page.locator('[data-id=projects]')).toHaveCount(0)
  const moved = await position()
  expect(moved).toBeGreaterThan(start + 300)
  await page.reload()
  await waitForDesktop(page)
  await expect.poll(position).toBe(moved)
  await page.mouse.click(30, 650, { button: 'right' })
  await page.getByText('Сбросить ярлыки').click()
  await expect.poll(position).toBe(start)
  await icon.click()
  await expect(page.locator('[data-id=projects]')).toBeVisible()
})

test('Меню рабочего стола доступно с клавиатуры', async ({ page }) => {
  const desktop = page.locator('aside')
  await desktop.focus()
  await page.keyboard.press('Shift+F10')
  const settings = desktop.getByRole('button', { name: 'Настройки' })
  await expect(settings).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(desktop).toBeFocused()
  await page.keyboard.press('Shift+F10')
  await page.setViewportSize({ width: 1200, height: 800 })
  await expect(desktop).toBeFocused()
  await page.keyboard.press('Shift+F10')
  await settings.click()
  await expect(page.locator('[data-id=settings]')).toBeVisible()
})

for (const withWindow of [true, false]) {
  const destination = withWindow ? 'в окно' : 'на панель'
  test('При скрытии меню фокус переходит ' + destination, async ({ page }) => {
    const wide = { width: 761, height: 800 }
    const narrow = { width: 760, height: 800 }
    const desktop = page.locator('aside')
    const home = page.locator('[data-id=home]')
    const panel = page.locator('nav [data-open=home]')
    const menu = desktop.getByRole('group', { includeHidden: true })
    await page.setViewportSize(wide)
    if (!withWindow) {
      await home.getByRole('button', { name: 'Закрыть' }).click()
    }
    await desktop.focus()
    await page.keyboard.press('Shift+F10')
    await expect(menu.getByRole('button', { name: 'Настройки' })).toBeFocused()
    await page.setViewportSize(narrow)
    await expect(menu).toHaveCount(0)
    await expect(withWindow ? home : panel).toBeFocused()
    await page.setViewportSize(wide)
    await expect(desktop).toBeVisible()
    await expect(withWindow ? home : panel).toBeFocused()
    await desktop.focus()
    await page.keyboard.press('Shift+F10')
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(desktop).toBeFocused()
    await expect(menu).toHaveCount(0)
    await panel.focus()
    await page.setViewportSize(narrow)
    await expect(desktop).toBeHidden()
    await expect(panel).toBeFocused()
  })
}

for (const side of ['left', 'right', 'top']) {
  test('Предпросмотр совпадает с положением окна — ' + side, async ({ page }) => {
    const home = page.locator('[data-id=home]')
    const original = await home.boundingBox()
    await home.locator('.title').hover({ position: { x: 220, y: 22 } })
    await page.mouse.down()
    if (side === 'top') {
      await page.mouse.move(600, 49)
    } else {
      await page.mouse.move(side === 'left' ? 1 : 1439, 300)
    }
    const preview = page.locator('[data-snap=' + side + ']')
    await expect(preview).toBeVisible()
    const target = await preview.boundingBox()
    await page.mouse.up()
    await expect(preview).toHaveCount(0)
    await expect.poll(() => home.boundingBox()).toEqual(target)
    if (side === 'top') {
      await home.locator('.maximize').click()
      await expect.poll(() => home.boundingBox()).toEqual(original)
    }
  })
}

test('Изменение размера во время перетаскивания отменяет запуск', async ({ page }) => {
  const icon = page.locator('aside [data-open=projects]')
  const initial = await icon.boundingBox()
  await icon.hover()
  await page.mouse.down()
  await page.mouse.move(60, 520, { steps: 8 })
  await expect(icon).toHaveClass(/moving/)
  await page.setViewportSize({ width: 1200, height: 800 })
  await expect.poll(() => icon.boundingBox()).toEqual(initial)
  await page.mouse.up()
  await expect(page.locator('[data-id=projects]')).toHaveCount(0)
})
