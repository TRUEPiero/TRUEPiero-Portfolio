import { expect, test, waitForDesktop } from './fixtures'

for (const [hash, view] of [
  ['#lab', 'cv'],
  ['#classic', 'os'],
]) {
  test(`Прямой вход ${hash} сохраняет настройку вида ${view}`, async ({ page }) => {
    await page.evaluate((value) => localStorage.setItem('view', value), view)
    // Смена одного хеша не запускает приложение заново.
    await page.goto('about:blank')
    await page.goto('./' + hash)
    await waitForDesktop(page)
    if (hash === '#lab') {
      await expect(page.locator('[data-id=lab]')).toBeVisible()
      await expect(page.locator('#classic')).toBeHidden()
    } else {
      await expect(page.locator('#classic')).toBeVisible()
      await expect(page.locator('#desk')).toBeHidden()
    }
    expect(await page.evaluate(() => localStorage.view)).toBe(view)
  })
}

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
    await expect(home.locator('.skills')).toContainText('TypeScript')
    await expect(home.locator('.contacts a')).toHaveAttribute('href', /^mailto:/)
    await expect(page.locator('nav button')).toHaveCount(7)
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
