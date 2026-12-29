import { expect, test } from './fixtures'

import type { Locator, Page } from '@playwright/test'

// Останавливаем настоящие анимации на первом кадре, чтобы измерения не зависели от скорости CI.
async function pauseEffects(page: Page) {
  await page.evaluate(() => {
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options)
      if (this.matches('#windows > section, .picker')) {
        animation.pause()
        animation.currentTime = 0
      }
      return animation
    }
  })
}

async function seek(target: Locator, fraction: number) {
  await target.evaluate((element, position) => {
    const [animation] = element.getAnimations()
    if (!animation?.effect) {
      throw new Error('Нет перехода окна')
    }
    const duration = animation.effect.getComputedTiming().duration
    if (typeof duration !== 'number') {
      throw new Error('Нет длительности перехода')
    }
    animation.currentTime = duration * position
  }, fraction)
}

async function finish(target: Locator) {
  await target.evaluate((element) => {
    for (const animation of element.getAnimations()) {
      animation.finish()
    }
  })
  await expect(target).toHaveCSS('transform', 'none')
}

async function rect(target: Locator) {
  const box = await target.boundingBox()
  if (!box) {
    throw new Error('Элемент не отображается')
  }
  return box
}

async function expectBounds(target: Locator, expected: Awaited<ReturnType<typeof rect>>) {
  const actual = await rect(target)
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(actual[key] - expected[key])).toBeLessThan(1)
  }
}

test.describe('Переходы окон', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('Окно открывается от перемещённого ярлыка и исчезает при закрытии', async ({ page }) => {
    const shortcut = page.locator('aside [data-open=projects]')
    await shortcut.hover()
    await page.mouse.down()
    await page.mouse.move(60, 520, { steps: 8 })
    await page.mouse.up()
    const source = await rect(shortcut)
    await pauseEffects(page)
    await shortcut.click()
    const projects = page.locator('[data-id=projects]')
    await expectBounds(projects, source)
    await projects.evaluate(async (element) => {
      const [effect] = element.getAnimations()
      effect.play()
      await effect.finished
    })
    await expect(projects).toHaveCSS('transform', 'none')
    await projects.getByTitle('Закрыть').click()
    await seek(projects, 0.5)
    await projects.evaluate((element) => element.getAnimations()[0].play())
    await expect(projects).toHaveCount(0)
  })

  test('Захват во время открытия сохраняет точку на заголовке', async ({ page }) => {
    await page.setViewportSize({ width: 1441, height: 900 })
    await pauseEffects(page)
    await page.locator('aside [data-open=projects]').click()
    const projects = page.locator('[data-id=projects]')
    const title = projects.locator('.title')
    const saved = () => page.evaluate(() => localStorage.getItem('winprojects'))
    await seek(projects, 0.21)
    const before = await rect(title)
    const x = Math.round(before.x + before.width * 0.4)
    const y = Math.round(before.y + before.height / 2)
    await page.mouse.click(x, y)
    expect(await saved()).toBeNull()
    await expectBounds(title, before)

    await page.mouse.down()
    await page.mouse.move(x + 6, y + 5)
    await expect(projects).toHaveCSS('transform', 'none')
    const after = await rect(title)
    expect(after.width).toBeGreaterThan(before.width)
    expect((x + 6 - after.x) / after.width).toBeCloseTo((x - before.x) / before.width, 3)
    expect((y + 5 - after.y) / after.height).toBeCloseTo((y - before.y) / before.height, 3)
    expect(await saved()).toBeNull()
    const dropped = await rect(projects)
    await page.mouse.up()
    await expectBounds(projects, dropped)
    const area = await rect(page.locator('#windows'))
    const [left, top, width, height] = JSON.parse((await saved()) ?? '[]')
    expect(left).toBeCloseTo(dropped.x - area.x, 1)
    expect(top).toBeCloseTo(dropped.y - area.y, 1)
    expect(width).toBe(dropped.width)
    expect(height).toBe(dropped.height)
  })

  for (const source of ['aside', 'nav']) {
    test('Терминал открывается от нажатого значка — ' + source, async ({ page }) => {
      await pauseEffects(page)
      const icon = page.locator(source + ' [data-open=terminal]')
      const terminal = page.locator('[data-id=terminal]')
      const dock = page.locator('nav [data-open=terminal]')
      await icon.press('Enter')
      await expectBounds(terminal, await rect(icon))
      await finish(terminal)
      const initial = await rect(terminal)
      const input = terminal.locator('#cmd')
      await expect(input).toBeFocused()
      await input.fill('status')
      await terminal.getByTitle('Свернуть').click()
      await expect(terminal).toHaveJSProperty('inert', true)
      await seek(terminal, 0.999)
      await expectBounds(terminal, await rect(dock))
      await terminal.evaluate((element) => element.getAnimations()[0].finish())
      await expect(terminal).toBeHidden()
      await dock.press('Enter')
      await expectBounds(terminal, await rect(dock))
      await expect(input).toBeFocused()
      await expect(input).toHaveValue('status')
      await finish(terminal)
      await expectBounds(terminal, initial)
    })
  }

  test('Быстрый возврат сохраняет ввод только после сворачивания', async ({ page }) => {
    await page.setViewportSize({ width: 1441, height: 900 })
    await pauseEffects(page)
    const dock = page.locator('nav [data-open=terminal]')
    const terminal = page.locator('[data-id=terminal]')
    const input = terminal.locator('#cmd')
    await dock.click()
    await finish(terminal)
    await input.fill('clear-on-close')
    const original = await input.elementHandle()
    for (const action of ['Свернуть', 'Закрыть']) {
      await terminal.getByTitle(action).click()
      await seek(terminal, 0.4)
      const current = await rect(terminal)
      await dock.click()
      await expect(terminal).toHaveCount(1)
      await expectBounds(terminal, current)
      await expect(input).toBeFocused()
      const restored = action === 'Свернуть'
      expect(await input.evaluate((node, previous) => node === previous, original)).toBe(restored)
      await expect(input).toHaveValue(restored ? 'clear-on-close' : '')
      await finish(terminal)
      expect(await terminal.evaluate((element) => element.getAnimations().length)).toBe(0)
    }
  })

  test('Заголовок не выделяется при повторной привязке', async ({ page }) => {
    await page.setViewportSize({ width: 1441, height: 900 })
    await page.locator('nav [data-open=terminal]').click()
    await page.locator('nav [data-open=projects]').click()
    await page.locator('aside').press('Shift+F10')
    await page.getByText('Закрепить справа').click()
    await page.locator('.picker').getByText('Терминал').click()
    await page.getByRole('separator').hover()
    await page.mouse.down()
    await page.mouse.move(845, 300)
    await page.mouse.up()
    const projects = page.locator('[data-id=projects]')
    const title = projects.locator('.title')
    await expect(title).toHaveCSS('user-select', 'none')
    await expect(projects.locator('.content')).not.toHaveCSS('user-select', 'none')
    await title.hover({ position: { x: 65, y: 22 } })
    await page.mouse.down()
    await page.mouse.move(800, 49, { steps: 6 })
    await page.mouse.up()
    await projects.getByTitle('Восстановить размер').click()

    await expect(projects).toHaveCSS('transform', 'none')

    await title.hover({ position: { x: 65, y: 22 } })
    await page.mouse.down()
    await page.mouse.move(1440, 250, { steps: 6 })
    await expect(page.locator('[data-snap=right]')).toBeVisible()
    await page.mouse.up()
    await expect(projects).toHaveCSS('left', '721px')
    expect(await page.evaluate(() => getSelection()?.toString())).toBe('')
  })

  test('Закрытие и встречная команда продолжаются с видимого кадра', async ({ page }) => {
    await pauseEffects(page)
    const dock = page.locator('nav [data-open=projects]')
    const projects = page.locator('[data-id=projects]')
    await dock.press('Enter')
    await seek(projects, 0.35)
    const opening = await rect(projects)
    await projects.getByTitle('Закрыть').press('Enter')
    await expect(projects).toHaveJSProperty('inert', true)
    await expect(projects).toHaveCSS('pointer-events', 'none')
    await expectBounds(projects, opening)
    await seek(projects, 0.5)
    const closing = await rect(projects)
    expect(closing.width).toBeLessThan(opening.width)
    await dock.press('Enter')
    await expect(projects).toHaveCount(1)
    await expect(projects).toBeFocused()
    await expectBounds(projects, closing)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(projects).toHaveCSS('transform', 'none')
    await projects.getByTitle('Закрыть').click()
    await expect(projects).toHaveCount(0)
  })

  test('Размер, привязка, карточки и прямое управление', async ({ page }) => {
    await pauseEffects(page)
    const home = page.locator('[data-id=home]')
    await finish(home)
    const initial = await rect(home)
    await home.locator('.maximize').press('Enter')
    await expectBounds(home, initial)
    await finish(home)
    const area = await rect(page.locator('#windows'))
    await expectBounds(home, area)
    await home.locator('.maximize').press('Enter')
    await expectBounds(home, area)
    await finish(home)
    await expectBounds(home, initial)
    await page.locator('nav [data-open=projects]').press('Enter')
    const projects = page.locator('[data-id=projects]')
    await finish(projects)
    await projects.locator('.title').hover({ position: { x: 150, y: 20 } })
    await page.mouse.down()
    await page.mouse.move(1, 200)
    await expect(projects).toHaveCSS('transform', 'none')
    const dragged = await rect(projects)
    await page.mouse.up()
    await expectBounds(projects, dragged)
    const picker = page.locator('.picker')
    await expect(picker).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await seek(picker, 0.3)
    await picker.getByText('Профиль').press('Enter')
    await expect(home).toBeFocused()
    await page.getByRole('separator').press('ArrowRight')
    await expect(home).toHaveCSS('transform', 'none')
    await expect(projects).toHaveCSS('transform', 'none')
    await expect(home).toHaveCSS('left', '736px')
  })

  test('Смена режима и переход через 760 отменяют движение', async ({ page }) => {
    await pauseEffects(page)
    const projects = page.locator('[data-id=projects]')
    await page.locator('[data-id=home] .primary').press('Enter')
    await expect(projects).not.toHaveCSS('transform', 'none')
    await page.locator('#mode').click()
    await page.locator('#mode').click()
    await expect(projects).toHaveCSS('transform', 'none')
    await projects.locator('.maximize').press('Enter')
    await page.setViewportSize({ width: 760, height: 800 })
    await expect(projects).toHaveCSS('transform', 'none')
    await expect(projects.getByTitle('Свернуть')).toBeFocused()
    await page.locator('nav [data-open=settings]').press('Enter')
    const settings = page.locator('[data-id=settings]')
    const mobile = await rect(page.locator('#windows'))
    expect((await rect(settings)).width).toBeGreaterThan(mobile.width * 0.9)
    await page.setViewportSize({ width: 761, height: 800 })
    await expect(settings).toHaveCSS('transform', 'none')
    expect(await page.evaluate(() => localStorage.getItem('winprojects'))).toBeNull()
  })
})

test('Уменьшенное движение отключает переходы окон и карточек', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await pauseEffects(page)
  await page.locator('nav [data-open=projects]').press('Enter')
  const projects = page.locator('[data-id=projects]')
  await expect(projects).toBeFocused()
  await page.locator('aside').press('Shift+F10')
  await page.getByText('Закрепить слева').click()
  await expect(page.locator('.picker')).toBeVisible()
  const effects = page.locator('#windows > section, .picker')
  const counts = await effects.evaluateAll((items) =>
    items.map((item) => item.getAnimations().length),
  )
  expect(counts).toEqual([0, 0, 0])
  await page.keyboard.press('Escape')
  await projects.getByTitle('Свернуть').click()
  await expect(projects).toBeHidden()
})
