import { expect, test, waitForDesktop } from './fixtures'

for (const width of [320, 390, 1440]) {
  test(`Профиль и панель приложений помещаются при ширине ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const home = page.locator('[data-id=home]')
    await expect(home.getByRole('heading', { name: 'TRUEPiero' })).toBeVisible()
    await expect(home.getByRole('button', { name: 'Проекты →' })).toBeVisible()
    await expect(home.getByRole('button', { name: 'DevLab' })).toBeVisible()
    await expect(home.getByRole('link', { name: /GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/TRUEPiero',
    )
    await expect(page.locator('nav button')).toHaveCount(8)
    await expect(page.locator('nav')).toBeInViewport({ ratio: 1 })
    const content = home.locator('.content')
    expect(await content.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  })
}

test('Светлая тема и альтернативные обои сохраняются вместе', async ({ page }) => {
  await page.click('nav [data-open=settings]')
  await page.getByLabel('Светлые окна').check()
  await page.getByLabel('Альтернативные обои').check()
  await page.reload()
  await waitForDesktop(page)
  await expect(page.locator('body.light.blue')).toBeVisible()
  const art = page.locator('[data-id=home] img.art')
  await expect(art).toBeVisible()
  await expect
    .poll(() => art.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0)
})
