import { endpoints } from '../app/data/endpoints'
import { profile, skillGroups } from '../app/data/profile'
import { expect, test, waitForDesktop } from './fixtures'

import type { Locator } from '@playwright/test'

const stacks = [
  'JavaScript TypeScript Vue Nuxt CSS PHP Bitrix Bun Elysia Prisma PostgreSQL',
  'Dart Flutter Python Django',
  'Linux Docker Nginx Traefik CI/CD Prometheus Grafana',
].map((group) => group.split(' '))

async function checkProfile(view: Locator) {
  const hero = view.locator('.hero')
  await expect(hero.getByRole('heading', { name: 'Владислав', exact: true })).toBeVisible()
  await expect(hero.getByText('Программист', { exact: true })).toBeVisible()
  await expect(hero.locator('.skills dt')).toHaveText([
    'Основной стек',
    'Дополнительный стек',
    'Инфраструктура',
  ])
  await expect(hero.locator('.skills dd')).toHaveText(stacks.map((group) => group.join(' · ')))
  await expect(hero.getByRole('link')).toHaveCount(3)
  await expect(hero.getByRole('link', { name: /GitHub/ })).toHaveAttribute(
    'href',
    'https://github.com/TRUEPiero',
  )
  await expect(hero.getByRole('link', { name: /Telegram @truepiero/ })).toHaveAttribute(
    'href',
    'https://t.me/truepiero',
  )
  const email = 'vladislav.akbashev@yandex.ru'
  await expect(hero.getByRole('link', { name: email })).toHaveAttribute('href', 'mailto:' + email)
  for (const name of ['Скопировать почту', 'Скопировать Telegram']) {
    const copy = hero.getByRole('button', { name, exact: true })
    await expect(copy).toBeVisible()
    await expect(copy).toBeEnabled()
  }
}

test('Метаданные содержат имя и ник автора', async ({ page }) => {
  const author = /Владислав.*TRUEPiero/

  await expect(page).toHaveTitle(author)
  for (const selector of [
    'meta[name=description]',
    'meta[property="og:title"]',
    'meta[property="og:description"]',
  ]) {
    await expect(page.locator(selector)).toHaveAttribute('content', author)
  }
})

test('API и терминал отдают единый список технологий без повторов', async ({ page }) => {
  const groups = Object.values(skillGroups)
  const skills = groups.flat()
  await page.locator('nav [data-open=terminal]').click()
  const command = page.locator('#cmd')

  await command.fill('cat skills.json')
  await command.press('Enter')

  expect(groups).toEqual(stacks)
  expect(groups.map((group) => group.length)).toEqual([11, 4, 7])
  expect(new Set(skills).size).toBe(skills.length)
  expect(profile.skills).toEqual(skills)
  expect(endpoints.skills).toEqual(skills)
  await expect(page.locator('#history')).toContainText(JSON.stringify(skills, null, 2))
})

for (const [hash, view] of [
  ['#lab', 'cv'],
  ['#lab', 'os'],
  ['#classic', 'os'],
]) {
  test(`Прямой вход ${hash} сохраняет настройку вида ${view}`, async ({ page }) => {
    await page.evaluate((value) => localStorage.setItem('view', value), view)
    // Смена одного хеша не запускает приложение заново.
    await page.goto('about:blank')
    await page.goto('./' + hash)
    await waitForDesktop(page)
    if (hash === '#lab') {
      const home = page.locator('[data-id=home]')
      await expect(home).toBeVisible()
      await expect(page.locator('#windows section')).toHaveCount(1)
      await checkProfile(home)
      await expect(page.locator('#classic')).toBeHidden()
    } else {
      const classic = page.locator('#classic')
      await expect(classic).toBeVisible()
      await expect(page.locator('#desk')).toBeHidden()
      await checkProfile(classic)
      const hero = classic.locator('.hero')
      await expect(hero.locator('h1, button, a')).toHaveCount(7)
      await expect(hero.locator('.row > *')).toHaveText(['Проекты', 'GitHub ↗'])
    }
    expect(await page.evaluate(() => localStorage.view)).toBe(view)
  })
}

for (const width of [320, 390, 1440]) {
  test(`Профиль и панель приложений помещаются при ширине ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    const home = page.locator('[data-id=home]')

    await checkProfile(home)
    await expect(home.getByRole('button', { name: 'Проекты', exact: true })).toBeVisible()
    await expect(home.getByRole('button', { name: 'Открыть терминал' })).toBeVisible()
    await expect(home.getByRole('button', { name: 'DevLab' })).toHaveCount(0)
    await expect(page.locator('nav button')).toHaveCount(5)
    await expect(page.locator('nav')).toBeInViewport({ ratio: 1 })
    const content = home.locator('.content')
    expect(await content.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    if (width === 1440) {
      await expect(content).toHaveJSProperty('scrollTop', 0)
      const targets = home.locator('.hero').locator('h1, button, a')
      await expect(targets).toHaveCount(8)
      for (const target of await targets.all()) {
        await expect(target).toBeInViewport({ ratio: 1 })
      }
    }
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
