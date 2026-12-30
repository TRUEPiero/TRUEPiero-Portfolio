import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { endpoints } from '../app/data/endpoints'
import { expect, test } from './fixtures'

import type { Page } from '@playwright/test'

const removed = /devlab|монитор|симулятор|req\/s/i
const titles = ['Профиль', 'Проекты', 'Терминал', 'Файлы', 'Настройки']

async function command(page: Page, line: string) {
  const input = page.locator('#cmd')
  await input.fill(line)
  await input.press('Enter')
}

test('В статике нет кода и снимка симулятора', async () => {
  const root = '.output/public'
  const files = await readdir(root, { recursive: true })

  expect(files).toContain('index.html')
  for (const file of files) {
    expect(file).not.toMatch(/devlab|LabWindow|SystemMonitor/i)
    if (/\.(js|css|html|json)$/.test(file)) {
      const text = await readFile(join(root, file), 'utf8')
      expect(text, file).not.toMatch(/DevLab|LabWindow|SystemMonitor|service redis stop|#pulse\b/i)
    }
  }
})

test('Профиль, ярлыки, метаданные и поиск предлагают только доступные приложения', async ({
  page,
}) => {
  await expect(page.locator('#pulse, [data-id=lab], [data-id=monitor]')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(removed)
  await expect(page).not.toHaveTitle(removed)
  const metadata = await page.evaluate(() =>
    Array.from(document.querySelectorAll('meta'), (tag) => tag.content),
  )
  expect(metadata.join(' ')).not.toMatch(removed)
  await expect(page.locator('aside [data-open]')).toHaveText(['Проекты', 'Терминал'])
  const dock = page.locator('nav button')
  await expect(dock).toHaveCount(titles.length)
  for (const [index, title] of titles.entries()) {
    await expect(dock.nth(index)).toHaveAccessibleName(title)
  }

  await page.keyboard.press('Control+k')

  const dialog = page.getByRole('dialog')
  await expect(dialog.locator(':scope > button')).toHaveText(titles)
  for (const query of ['lab', 'monitor', 'Монитор']) {
    await dialog.getByRole('textbox').fill(query)

    await expect(dialog.getByRole('status')).toHaveText('Ничего не найдено')
    await expect(dialog.locator(':scope > button')).toHaveCount(0)
  }
})

test('В каталоге и классическом виде одинаковые семь проектов', async ({ page }) => {
  const names = endpoints.projects.map((project) => project.name)
  const catalog = page.locator('[data-id=projects]')
  await page.locator('nav [data-open=projects]').click()

  expect(names).toHaveLength(7)
  await expect(catalog.locator('.card h3')).toHaveText(names)
  await expect(catalog).not.toContainText(removed)

  await catalog.getByRole('searchbox').fill('devlab')

  await expect(catalog.getByRole('status')).toHaveText('Проекты не найдены')

  await page.locator('#mode').click()

  await expect(page.locator('#classic .card h3')).toHaveText(names)
  await expect(page.locator('#classic')).not.toContainText(removed)
})

test('Терминал не предлагает и не запускает отключённые приложения и команды', async ({ page }) => {
  const output = page.locator('#history')
  await page.locator('nav [data-open=terminal]').click()

  await command(page, 'help')

  await expect(output).toContainText('open home | projects | terminal | files | settings')
  await expect(output).not.toContainText(/\b(lab|monitor|status|service)\b/i)

  for (const id of ['lab', 'monitor']) {
    await command(page, 'open ' + id)

    await expect(output).toContainText('$ open ' + id + '\nНет приложения')
    await expect(page.locator(`[data-id="${id}"]`)).toHaveCount(0)
    await expect(page.locator('#cmd')).toBeFocused()
  }

  for (const line of ['status', 'service redis stop', 'service redis start']) {
    await command(page, line)

    await expect(output).toContainText('$ ' + line + '\nНеизвестная команда · help')
  }
})

test('Локальный curl сразу возвращает те же данные, что и файлы', async ({ page }) => {
  const requests: string[] = []
  await page.locator('nav [data-open=terminal]').click()
  page.on('request', (request) => {
    if (['fetch', 'xhr'].includes(request.resourceType())) {
      requests.push(request.url())
    }
  })

  for (const [key, data] of Object.entries(endpoints)) {
    await command(page, 'curl /api/' + key)

    const result = '200 OK\n' + JSON.stringify(data, null, 2)
    expect(await page.locator('#history').textContent()).toContain(result)
  }
  expect(requests).toEqual([])

  await command(page, 'curl /api/unknown')

  await expect(page.locator('#history')).toContainText('404 Not Found')

  await command(page, 'cd projects')
  await command(page, 'ls')

  const output = page.locator('#history')
  await expect(output).toContainText('0.json 1.json 2.json 3.json 4.json 5.json 6.json')
  await expect(output).not.toContainText('7.json')
  for (const [index, project] of endpoints.projects.entries()) {
    await command(page, 'cat ' + index + '.json')

    await expect(output).toContainText(
      '$ cat ' + index + '.json\n' + JSON.stringify(project, null, 2),
    )
  }
  await expect(output).not.toContainText(removed)

  await command(page, 'files')

  const files = page.locator('[data-id=files]')
  await expect(files).toBeFocused()
  for (const [key, data] of Object.entries(endpoints)) {
    await files.locator(`[data-file="${key}"]`).click()

    await expect(files.locator('pre')).toHaveText(JSON.stringify(data, null, 2))
    await expect(files).not.toContainText(removed)
  }
})
