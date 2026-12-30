import snapshot from '../app/data/github-stats.json' with { type: 'json' }
import { profile } from '../app/data/profile'
import { projectMedia } from '../app/data/project-media'
import { repositoriesFor, type RepositoryStats } from '../app/data/repositories'
import { showcase } from '../app/data/showcase'
import { expect, test, waitForDesktop } from './fixtures'

import type { Locator } from '@playwright/test'

async function expectImage(image: Locator, url: string) {
  await expect(image).toHaveJSProperty('src', url)
  await expect
    .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0)
}

test('Первый ряд проектов полностью виден при открытии на 1440 × 940', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  const content = page.locator('[data-id=projects] .content')

  await page.locator('nav [data-open=projects]').click()

  await expect(content).toHaveJSProperty('scrollTop', 0)
  const firstRow = content.locator('.card:nth-child(-n+3)')
  await expect(firstRow).toHaveCount(3)
  for (const card of await firstRow.all()) {
    await expect(card).toBeInViewport({ ratio: 1 })
    await expect(card.locator('.actions')).toBeInViewport({ ratio: 1 })
  }
})

test('Семь карточек и восемь ссылок на репозитории', async ({ page }) => {
  const repositories = [
    ['Holder', 'Фронтенд', 'holder-frontend'],
    ['Holder', 'Бэкенд', 'holder-backend'],
    ['Restaurant Booking', 'Исходный код', 'restaurant.booking'],
    ['Mockly', 'Исходный код', 'Mockly'],
    ['JSON Everywhere', 'Исходный код', 'JSON-Everywhere'],
    ['CSS Playground', 'Исходный код', 'CSS-Playground'],
    ['Праздничные эффекты', 'Исходный код', 'Holydays-Effect'],
    ['Developer OS', 'Исходный код', 'truepiero.github.io'],
  ]
  await page.locator('nav [data-open=projects]').click()
  const catalog = page.locator('[data-id=projects]')
  const cards = catalog.locator('.card')
  await expect(cards).toHaveCount(7)
  await expect(catalog.getByRole('link')).toHaveCount(8)
  for (const [name, label, path] of repositories) {
    const card = cards.filter({ has: page.getByRole('heading', { name, exact: true }) })
    const link = card.getByRole('link', { name: label })
    await expect(link).toHaveAttribute('href', 'https://github.com/TRUEPiero/' + path)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /\bnoopener\b/)
  }
})

async function expectStats(report: Locator, stats: RepositoryStats | undefined) {
  if (!stats) {
    await expect(report).toContainText('Статистика пока недоступна')
    await expect(report.locator('dl, time, .bar')).toHaveCount(0)
    return
  }

  const dates = report.locator('.dates span')
  await expect(dates.last().locator('time')).toHaveAttribute('datetime', stats.collectedAt)
  const commit = dates.first().locator('time')
  if (stats.lastCommit) {
    await expect(commit).toHaveAttribute('datetime', stats.lastCommit)
  } else {
    await expect(commit).toHaveCount(0)
  }

  await expect(report.locator('dd')).toHaveText([
    String(stats.stars),
    String(stats.forks),
    String(stats.commits),
    stats.license ?? 'Не указана',
  ])
  const languages = Object.entries(stats.languages).filter(([, bytes]) => bytes > 0)
  const total = languages.reduce((sum, [, bytes]) => sum + bytes, 0)
  if (!total) {
    await expect(report.locator('.bar')).toHaveCount(0)
    await expect(report).toContainText('Нет данных о языках')
    return
  }

  const segments = report.locator('.bar span')
  await expect(segments).toHaveCount(languages.length)
  const sorted = languages.sort((a, b) => b[1] - a[1])
  for (const [index, [name, bytes]] of sorted.entries()) {
    const item = report.locator('li').nth(index)
    await expect(item).toContainText(name)
    await expect(item.locator('span')).toHaveText(/\d%$/)
    const width = await segments.nth(index).evaluate((el: HTMLElement) => el.style.width)
    expect(parseFloat(width)).toBeCloseTo((100 * bytes) / total, 2)
  }
}

test('Карточки и обе части Holder используют локальный снимок GitHub', async ({ page }) => {
  const statsByUrl: Partial<Record<string, RepositoryStats>> = snapshot
  const requests: string[] = []
  await page.route(/^https?:\/\/([\w-]+\.)*github\.com\//, (route) => {
    requests.push(route.request().url())
    return route.abort()
  })
  await page.reload()
  await waitForDesktop(page)
  await page.locator('nav [data-open=projects]').click()
  const catalog = page.locator('[data-id=projects]')

  for (const project of profile.projects) {
    const repos = repositoriesFor(project)
    const commits = repos.flatMap(({ url }) => statsByUrl[url]?.lastCommit ?? [])
    const heading = page.getByRole('heading', { name: project.name, exact: true })
    const card = catalog.locator('.card').filter({ has: heading })
    const date = card.locator('.identity time')
    if (commits.length) {
      const latest = Math.max(...commits.map(Date.parse))
      await expect(date).toBeVisible()
      expect(Date.parse((await date.getAttribute('datetime')) ?? '')).toBe(latest)
    } else {
      await expect(date).toHaveCount(0)
    }

    await card.locator('.details').click()

    const reports = card.locator('.repositories article')
    await expect(reports).toHaveCount(project.name === 'Holder' ? 2 : 1)
    for (const [index, repo] of repos.entries()) {
      const report = reports.nth(index)
      await expect(report.getByRole('heading')).toHaveText(repo.label)
      await expectStats(report, statsByUrl[repo.url])
    }

    await catalog.locator('.back').click()
  }

  expect(requests).toEqual([])
})

test('Все обложки, технологии и подробности используют материалы проекта', async ({
  page,
  baseURL,
}) => {
  const catalog = page.locator('[data-id=projects]')
  const url = (src: string) => new URL(src.slice(1), baseURL).href
  await page.locator('nav [data-open=projects]').click()

  for (const project of profile.projects) {
    const card = catalog.locator('.card').filter({ hasText: project.name })
    const cover = card.locator('.cover img')
    await cover.scrollIntoViewIfNeeded()

    await expectImage(cover, url(projectMedia[project.name].shots[0].src))
    await expect(card.locator('.summary p')).toHaveText(project.description)
    const technologies = project.stack.split(' · ')
    await expect(card.locator('.stack span')).toHaveText(technologies)
    await expect(card.locator('.stack svg')).toHaveCount(technologies.length)
  }

  await expect(catalog.locator('.extra-stack')).toHaveCount(0)
  await expect(page.locator('.gallery')).toHaveCount(0)
  const loaded = await page.evaluate(() =>
    performance.getEntriesByType('resource').map((r) => r.name),
  )
  for (const { shots } of Object.values(projectMedia)) {
    expect(loaded).not.toContain(url(shots[1].src))
  }

  for (const { name, stack } of profile.projects) {
    const button = catalog.getByRole('button', { name: 'Подробнее о ' + name })
    const story = showcase[name]
    const { shots } = projectMedia[name]

    await button.click()

    const expanded = catalog.locator('.expanded')
    await expect(catalog.locator('.back')).toBeFocused()
    await expect(expanded.locator('h3')).toHaveText(name)
    const main = stack.split(' · ')
    const technologies = [...main, ...story.extraStack].map((item) => item.trim().toLowerCase())
    expect(new Set(technologies).size, name).toBe(technologies.length)
    await expect(expanded.locator('.stack span')).toHaveText(main)
    await expect(expanded.getByRole('heading', { name: 'Также в проекте' })).toBeVisible()
    await expect(expanded.locator('.extra-stack li')).toHaveText(story.extraStack)

    await expect(expanded.locator('.features li')).toHaveText(story.features)
    await expect(expanded.locator('.architecture li')).toHaveCount(3)
    await expect(expanded.locator('.architecture li')).toHaveText(story.steps)
    const breakdown = expanded.locator('.breakdown')
    await expect(breakdown.getByRole('heading', { name: /Проблема/i })).toHaveCount(0)
    if (story.challenge) {
      expect(name).not.toBe('Developer OS')
      await expect(breakdown.locator('.engineering h4')).toHaveText(['Задача', 'Решение'])
      const paragraphs = breakdown.locator('.engineering p')
      await expect(paragraphs).toHaveText([/\S/, /\S/])
      await expect(paragraphs).toHaveText([story.challenge, story.decision])
    } else {
      expect(name).toBe('Developer OS')
      await expect(breakdown.locator('.engineering')).toHaveCount(0)
      await expect(breakdown.getByRole('heading', { name: /Задача|Решение/ })).toHaveCount(0)
      await expect(breakdown.locator('.architecture p')).toHaveText(/\S/)
      await expect(breakdown.locator('.architecture p')).toHaveText(story.decision)
    }

    if (name === 'Restaurant Booking') {
      await expect(breakdown).toContainText(/карт[а-яё]*\s+зала/i)
    }
    if (name === 'JSON Everywhere') {
      await expect(breakdown).toContainText(/\bZod\b/i)
    }

    await expect(expanded.getByRole('link')).toHaveCount(name === 'Holder' ? 2 : 1)
    const thumbnails = expanded.locator('.thumbnails button')
    await expect(thumbnails).toHaveText(shots.map((shot) => shot.caption))
    for (const [position, shot] of shots.entries()) {
      await thumbnails.nth(position).click()

      await expect(thumbnails.nth(position)).toHaveAttribute('aria-pressed', 'true')
      await expectImage(expanded.locator('.enlarge img'), url(shot.src))
    }

    await catalog.getByText('К проектам').click()

    await expect(button).toBeFocused()
    await expect(catalog.locator('.gallery')).toHaveCount(0)
  }
})

test('Снимок Developer OS и запуск терминала', async ({ page, baseURL }) => {
  await page.locator('nav [data-open=projects]').click()
  const catalog = page.locator('[data-id=projects]')

  await catalog.getByRole('button', { name: 'Подробнее о Developer OS' }).click()

  const image = catalog.getByAltText('Интерфейс Developer OS')
  await expectImage(image, new URL('desktop.jpg', baseURL).href)

  await catalog.getByRole('button', { name: 'Открыть' }).click()

  await expect(page.locator('[data-id=terminal]')).toBeVisible()
  await expect(page.locator('#cmd')).toBeFocused()
})

test('Поиск находит проекты по дополнительным технологиям', async ({ page }) => {
  await page.locator('nav [data-open=projects]').click()
  const catalog = page.locator('[data-id=projects]')
  const search = catalog.getByRole('searchbox')
  const results = catalog.locator('.card:visible h3')

  await search.fill('prisma')

  await expect(results).toHaveText(['Holder'])

  await search.fill('Konva')

  await expect(results).toHaveText(['Restaurant Booking'])
})

test('Фильтры и фокус сохраняются после просмотра проекта', async ({ page }) => {
  await page.locator('[data-id=home] .primary').click()
  const catalog = page.locator('[data-id=projects]')
  const search = catalog.getByRole('searchbox')
  const results = catalog.locator('.card:visible h3')
  const names = ['Mockly', 'JSON Everywhere', 'CSS Playground']
  const extensions = catalog.getByRole('button', { name: 'Расширения' })

  await search.fill('mockLY')

  await expect(catalog.locator('.card:visible')).toHaveCount(1)

  await search.fill('vue')

  await expect(results).toHaveText(['Holder', 'Restaurant Booking', ...names, 'Developer OS'])

  await extensions.click()

  await expect(results).toHaveText(names)
  const details = catalog.getByRole('button', { name: 'Подробнее о Mockly' })
  await details.click()
  await expect(catalog.locator('.architecture li').first()).toBeVisible()
  await expect(catalog.locator('.architecture li')).toHaveText(showcase.Mockly.steps)
  await catalog.getByText('К проектам').click()
  await expect(details).toBeFocused()
  await expect(search).toHaveValue('vue')
  await expect(extensions).toHaveAttribute('aria-pressed', 'true')
  await expect(results).toHaveText(names)
  await search.fill('postgresql')
  await catalog.getByText('Сбросить').click()
  await expect(catalog.locator('.card:visible')).toHaveCount(7)
})

for (const classic of [false, true]) {
  const mode = classic ? 'классический вид' : 'окно'
  test(`Каталог и галерея на 320 px — ${mode}`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    if (classic) {
      await page.evaluate(() => localStorage.setItem('light', '1'))
      await page.goto('./#classic')
      await page.reload()
      await waitForDesktop(page)
      await expect(page.locator('body')).toHaveClass(/light/)
      await expect(page.locator('#classic .skills')).toContainText('TypeScript')
      await expect(page.locator('#classic .contacts a[href^="mailto:"]')).toBeVisible()
    } else {
      await page.locator('nav [data-open=projects]').tap()
    }
    const view = page.locator(classic ? '#classic' : '[data-id=projects] .content')
    const cover = view.getByRole('button', { name: 'Посмотреть проект Developer OS' })
    const heading = page.getByRole('heading', { name: 'Developer OS', exact: true })
    const actions = view.locator('.card').filter({ has: heading }).locator('.actions')
    const terminal = actions.getByRole('button', { name: 'Открыть терминал' })
    const source = actions.getByRole('link', { name: 'Исходный код' })
    await expect(view.locator('.card')).toHaveCount(7)
    await expect(view.locator('.card:visible h3')).toHaveText(profile.projects.map((p) => p.name))
    await expect(terminal).toHaveCount(0)
    await expect(source).toBeVisible()
    expect(await view.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)

    await view.getByRole('button', { name: 'Подробнее о Holder' }).tap()

    await expect(view.locator('.repositories h5')).toHaveText(['Фронтенд', 'Бэкенд'])
    expect(await view.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)

    await view.locator('.back').tap()
    await cover.tap()

    await expect(terminal).toBeVisible()
    await expect(source).toBeVisible()
    const opener = view.locator('.enlarge')
    await expectImage(opener.locator('img'), new URL('desktop.jpg', baseURL).href)
    await expect(opener.locator('img')).toHaveJSProperty('naturalWidth', 1200)
    expect(await view.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)

    await opener.tap()

    const dialog = page.getByRole('dialog', { name: /Галерея/ })
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('img')).toHaveCSS('object-fit', 'contain')
    await expect(dialog.locator('img')).toBeInViewport({ ratio: 1 })
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)

    const zoom = dialog.getByRole('button', { name: 'Приблизить снимок' })
    const pan = dialog.locator('.pan')
    await dialog.locator('img').tap()

    await expect(dialog.getByRole('button', { name: 'Уместить снимок целиком' })).toBeVisible()
    await pan.evaluate((el) => el.scrollTo(el.scrollWidth, el.scrollHeight))
    expect(await pan.evaluate((el) => el.scrollLeft > 0 && el.scrollTop > 0)).toBe(true)
    for (const button of await dialog.getByRole('button').all()) {
      await expect(button).toBeInViewport({ ratio: 1 })
    }

    await dialog.getByRole('button', { name: 'Следующий снимок' }).tap()

    await expect(zoom).toBeVisible()
    await expect(pan).toHaveJSProperty('scrollLeft', 0)
    await expect(pan).toHaveJSProperty('scrollTop', 0)
    await expectImage(dialog.locator('img'), new URL('projects/os-2.jpg', baseURL).href)

    await dialog.getByRole('button', { name: 'Предыдущий снимок' }).tap()

    await expectImage(dialog.locator('img'), new URL('desktop.jpg', baseURL).href)

    await zoom.tap()
    await dialog.getByRole('button', { name: 'Закрыть галерею' }).tap()

    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()

    await opener.tap()

    await expect(zoom).toBeVisible()
    await expect(dialog.locator('img')).toBeInViewport({ ratio: 1 })

    await dialog.getByRole('button', { name: 'Закрыть галерею' }).tap()
    await view.getByText('К проектам').tap()

    await expect(cover).toBeFocused()
    await expect(terminal).toHaveCount(0)
  })
}

test('Стрелки и Escape возвращают к снимку, затем к позиции в списке', async ({ page }) => {
  await page.locator('nav [data-open=projects]').click()
  const content = page.locator('[data-id=projects] .content')
  const details = content.getByRole('button', { name: 'Подробнее о CSS Playground' })
  const scroll = () => content.evaluate((el) => el.scrollTop)
  await details.scrollIntoViewIfNeeded()
  await details.focus()
  const listTop = await scroll()
  expect(listTop).toBeGreaterThan(0)

  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')

  const opener = content.locator('.enlarge')
  await expect(opener).toBeFocused()
  const detailTop = await scroll()

  await page.keyboard.press('Enter')

  const dialog = page.getByRole('dialog', { name: /Галерея/ })
  await expect(dialog.getByRole('button', { name: 'Закрыть галерею' })).toBeFocused()
  const [first, second] = projectMedia['CSS Playground'].shots
  await expect(dialog).toContainText(first.caption)

  await page.keyboard.press('Tab')

  const zoom = dialog.getByRole('button', { name: 'Приблизить снимок' })
  await expect(zoom).toBeFocused()

  await page.keyboard.press('Space')

  const fit = dialog.getByRole('button', { name: 'Уместить снимок целиком' })
  await expect(fit).toBeFocused()
  const scrollLeft = () => dialog.locator('.pan').evaluate((el) => el.scrollLeft)
  const center = await scrollLeft()

  await page.keyboard.press('Shift+ArrowRight')

  expect(await scrollLeft()).toBeGreaterThan(center)
  await expect(dialog).toContainText(first.caption)

  await page.keyboard.press('Enter')

  await expect(zoom).toBeFocused()

  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')

  await expect(zoom).toBeFocused()
  await expect(dialog).toContainText(second.caption)

  await page.keyboard.press('ArrowLeft')

  await expect(dialog).toContainText(first.caption)

  await page.keyboard.press('Escape')

  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()
  expect(await scroll()).toBe(detailTop)

  await content.locator('.back').click()

  await expect(details).toBeFocused()
  expect(await scroll()).toBe(listTop)
})

test('Предпросмотр меняет масштаб без сдвига и учитывает уменьшение движения', async ({ page }) => {
  await page.locator('nav [data-open=projects]').click()
  const card = page.locator('[data-id=projects] .card').first()
  const frame = card.locator('.frame')
  const scale = () => frame.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
  const initial = await card.boundingBox()
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  await card.locator('.cover').hover()

  await expect.poll(scale).toBeGreaterThan(1)
  await expect(frame).not.toHaveCSS('transition-duration', '0s')
  expect(await card.boundingBox()).toEqual(initial)

  await page.mouse.move(0, 0)
  await expect.poll(scale).toBe(1)
  await card.locator('.details').focus()

  await expect.poll(scale).toBeGreaterThan(1)

  await page.emulateMedia({ reducedMotion: 'reduce' })

  await expect(frame).toHaveCSS('transform', 'none')
  await expect(frame).toHaveCSS('transition-duration', '0s')
})
