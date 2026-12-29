import { expect, test } from './fixtures'

test('Восемь карточек содержат описания и семь ссылок на репозитории', async ({ page }) => {
  const repositories = [
    ['Holder', 'Фронтенд', 'holder-frontend'],
    ['Holder', 'Бэкенд', 'holder-backend'],
    ['Restaurant Booking', 'Исходный код', 'restaurant.booking'],
    ['Mockly', 'Исходный код', 'Mockly'],
    ['JSON Everywhere', 'Исходный код', 'JSON-Everywhere'],
    ['CSS Playground', 'Исходный код', 'CSS-Playground'],
    ['Праздничные эффекты', 'Исходный код', 'Holydays-Effect'],
  ]
  await page.locator('nav [data-open=projects]').click()
  const catalog = page.locator('[data-id=projects]')
  const cards = catalog.locator('.card')
  await expect(cards).toHaveCount(8)
  await expect(catalog.getByRole('link')).toHaveCount(7)
  for (const [name, label, path] of repositories) {
    const card = cards.filter({ has: page.getByRole('heading', { name, exact: true }) })
    const link = card.getByRole('link', { name: label })
    await expect(link).toHaveAttribute('href', 'https://github.com/TRUEPiero/' + path)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /\bnoopener\b/)
  }
  for (const button of await catalog.locator('.details').all()) {
    await button.click()
    await expect(catalog.locator('.architecture li')).toHaveCount(3)
    await expect(catalog.locator('.architecture p')).toHaveText(/\S/)
    await catalog.getByText('К проектам').click()
  }
})

for (const [name, file, app] of [
  ['DevLab', 'devlab.jpg', 'lab'],
  ['Developer OS', 'desktop.jpg', 'terminal'],
]) {
  test(`Снимок и запуск приложения — ${name}`, async ({ page, baseURL }) => {
    await page.locator('nav [data-open=projects]').click()
    const catalog = page.locator('[data-id=projects]')
    await catalog.getByRole('button', { name: 'Подробнее о ' + name }).click()
    const image = catalog.getByAltText('Интерфейс ' + name)
    await expect(image).toHaveJSProperty('src', new URL(file, baseURL).href)
    await expect
      .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0)
    await catalog.getByRole('button', { name: 'Открыть' }).click()
    await expect(page.locator(`[data-id="${app}"]`)).toBeVisible()
  })
}

test('Фильтры и фокус сохраняются после просмотра проекта', async ({ page }) => {
  await page.locator('[data-id=home] .primary').click()
  const catalog = page.locator('[data-id=projects]')
  const search = catalog.getByRole('searchbox')
  await search.fill('mockLY')
  await expect(catalog.locator('.card:visible')).toHaveCount(1)
  await search.fill('vue')
  const extensions = catalog.getByRole('button', { name: 'Расширения' })
  await extensions.click()
  const results = catalog.locator('.card:visible h3')
  const names = ['Mockly', 'JSON Everywhere', 'CSS Playground']
  await expect(results).toHaveText(names)
  const details = catalog.getByRole('button', { name: 'Подробнее о Mockly' })
  await details.click()
  await expect(catalog.getByText('Fetch или XHR')).toBeVisible()
  await catalog.getByText('К проектам').click()
  await expect(details).toBeFocused()
  await expect(search).toHaveValue('vue')
  await expect(extensions).toHaveAttribute('aria-pressed', 'true')
  await expect(results).toHaveText(names)
  await search.fill('postgresql')
  await catalog.getByText('Сбросить').click()
  await expect(catalog.locator('.card:visible')).toHaveCount(8)
})

test('На телефоне доступны контакты и снимок DevLab', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('./#classic')
  await page.reload()
  const classic = page.locator('#classic')
  await expect(classic.locator('.skills')).toContainText('TypeScript')
  await expect(classic.locator('.contacts a[href^="mailto:"]')).toBeVisible()
  await classic.getByRole('button', { name: 'Подробнее о DevLab' }).click()
  const image = classic.getByAltText('Интерфейс DevLab')
  await expect(image).toHaveJSProperty('naturalWidth', 1200)
  expect(await classic.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})
