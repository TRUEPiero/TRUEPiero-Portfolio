import type { Locator, Page } from '@playwright/test'
import { expect, test, waitForDesktop } from './fixtures'

async function reload(page: Page) {
  await page.reload()
  await waitForDesktop(page)
}

async function bounds(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) {
    throw new Error('Окно не отображается')
  }
  return box
}

async function drag(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 10 })
  await page.mouse.up()
}

test('Повреждённая геометрия не мешает запуску и не затрагивает другие окна', async ({ page }) => {
  const home = page.locator('[data-id=home]')
  const initial = await bounds(home)
  for (const raw of ['{', '[1,2,-1,50]', '[1,null,10,30]']) {
    await page.evaluate((value) => {
      localStorage.winhome = value
      localStorage.winprojects = '[50,50,400,300]'
    }, raw)
    await reload(page)
    expect(await bounds(home)).toEqual(initial)
    expect(await page.evaluate(() => localStorage.winprojects)).toBe('[50,50,400,300]')
  }
})

test('Первый выход из мобильного режима восстанавливает геометрию без записи', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  const saved = '[88, 99, 640, 400]'
  await page.evaluate((value) => localStorage.setItem('winhome', value), saved)
  await reload(page)
  const home = page.locator('[data-id=home]')
  await expect(home.locator('.maximize')).toHaveCount(0)
  await page.setViewportSize({ width: 1200, height: 800 })
  await expect.poll(() => bounds(home)).toEqual({ x: 88, y: 147, width: 640, height: 400 })
  expect(await page.evaluate(() => localStorage.winhome)).toBe(saved)
})

test('Только изменённое окно сохраняет положение и размер', async ({ page }) => {
  await page.evaluate(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('win')) {
        sessionStorage.writes = (sessionStorage.writes ?? '') + key + ' '
      }
      write.call(this, key, value)
    }
  })
  const writes = () => page.evaluate(() => sessionStorage.writes ?? '')
  const home = page.locator('[data-id=home]')
  await page.click('nav [data-open=projects]')
  await page.click('nav [data-open=home]')
  await expect(home).toBeFocused()
  expect(await writes()).toBe('')

  const start = await bounds(home)
  await drag(page, start.x + 250, start.y + 15, 150, 40)
  const moved = await bounds(home)
  expect(moved.x).toBe(start.x + 150)
  expect(await writes()).toBe('winhome ')

  await drag(page, moved.x + moved.width - 6, moved.y + moved.height - 6, -90, -50)
  const resized = await bounds(home)
  expect(resized.width).toBeLessThan(moved.width)
  expect(resized.height).toBeLessThan(moved.height)
  expect(await writes()).toBe('winhome winhome ')
  await reload(page)
  expect(await bounds(home)).toEqual(resized)
})

for (const mode of ['Свернуть', 'Развернуть', 'Классический вид']) {
  test(`Окно остаётся доступным после сужения экрана — ${mode}`, async ({ page }) => {
    const saved = '[1110,210,670,404]'
    await page.setViewportSize({ width: 1920, height: 900 })
    await page.evaluate((value) => localStorage.setItem('winhome', value), saved)
    await reload(page)
    const home = page.locator('[data-id=home]')
    expect((await bounds(home)).x).toBe(1110)
    await page.getByRole('button', { name: mode, exact: true }).click()
    await page.setViewportSize({ width: 800, height: 900 })
    if (mode === 'Свернуть') {
      await page.click('nav [data-open=home]')
    }
    if (mode === 'Развернуть') {
      await home.getByRole('button', { name: 'Восстановить размер' }).click()
    }
    if (mode === 'Классический вид') {
      await page.click('#mode')
    }

    for (const width of [800, 390, 960]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(home).toBeVisible()
      await expect(home).not.toHaveClass(/full/)
      await expect
        .poll(() =>
          home.evaluate((element) => {
            const rect = element.getBoundingClientRect()
            const desk = element.parentElement!.getBoundingClientRect()
            return (
              rect.left >= desk.left &&
              rect.top >= desk.top &&
              rect.right <= desk.right &&
              rect.bottom <= desk.bottom
            )
          }),
        )
        .toBe(true)
    }
    expect(await page.evaluate(() => localStorage.winhome)).toBe(saved)
  })
}

test('Сброс удаляет геометрию, сохраняя тему', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.light = '1'
    localStorage.winhome = '[0,0,500,300]'
    localStorage.winprojects = '[10,20,600,400]'
  })
  await page.click('nav [data-open=settings]')
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Сбросить расположение окон' }).click(),
  ])
  await waitForDesktop(page)
  await expect(page.locator('body')).toHaveClass(/light/)
  const keys = await page.evaluate(() => Object.keys(localStorage))
  expect(keys.filter((key) => key.startsWith('win'))).toEqual([])
})

test('При запрете хранилища работают смена вида и перемещение, сброс объясняет ошибку', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Denied', 'SecurityError')
      },
    })
  })
  await reload(page)
  await page.click('#mode')
  await expect(page.locator('#classic')).toBeVisible()
  await page.click('#mode')
  const home = page.locator('[data-id=home]')
  const start = await bounds(home)
  await drag(page, start.x + 200, start.y + 15, 50, 10)
  expect((await bounds(home)).x).toBe(start.x + 50)
  await page.click('nav [data-open=settings]')
  await page.getByRole('button', { name: 'Сбросить расположение окон' }).click()
  await expect(page.getByRole('status')).toContainText('Не удалось сбросить')
})
