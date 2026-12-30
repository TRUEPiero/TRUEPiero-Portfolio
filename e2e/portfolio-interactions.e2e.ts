import { expect, test } from './fixtures'

import type { Locator, Page } from '@playwright/test'

function button(root: Locator, name: string) {
  return root.getByRole('button', { name, exact: true })
}

for (const mode of ['окно', 'классический вид']) {
  test('Копирование контактов и повтор после отказа — ' + mode, async ({ page }) => {
    const clipboard = await page.evaluateHandle(() => {
      const attempts: string[] = []
      let finish: (allowed: boolean) => void
      async function writeText(text: string) {
        attempts.push(text)
        const allowed = await new Promise<boolean>((resolve) => {
          finish = resolve
        })
        if (!allowed) {
          throw new DOMException('Нет доступа', 'NotAllowedError')
        }
      }
      Object.defineProperty(navigator, 'clipboard', { value: { writeText } })
      return { attempts, complete: (allowed: boolean) => finish(allowed) }
    })
    if (mode === 'классический вид') {
      await page.locator('#mode').click()
    }
    const hero = page.locator(mode === 'окно' ? '[data-id=home] .hero' : '#classic .hero')
    const email = button(hero, 'Скопировать почту')
    const telegram = button(hero, 'Скопировать Telegram')
    const status = page.locator('#toast[role=status]')

    await email.press('Enter')

    await expect(email).toHaveAttribute('aria-busy', 'true')
    await expect(status).toHaveCount(0)

    await clipboard.evaluate((mock) => mock.complete(true))

    await expect(status).toHaveText('Скопировано — vladislav.akbashev@yandex.ru')
    await expect(email).toBeFocused()

    await telegram.click()
    await expect(telegram).toHaveAttribute('aria-busy', 'true')
    await clipboard.evaluate((mock) => mock.complete(false))

    await expect(status).toContainText('Не удалось скопировать')
    await expect(telegram).toBeEnabled()
    await expect(hero.getByRole('link', { name: /Telegram/ })).toHaveAttribute(
      'href',
      'https://t.me/truepiero',
    )

    await telegram.click()
    await expect(telegram).toHaveAttribute('aria-busy', 'true')
    await clipboard.evaluate((mock) => mock.complete(true))

    await expect(status).toHaveText('Скопировано — @truepiero')
    expect(await clipboard.evaluate((mock) => mock.attempts)).toEqual([
      'vladislav.akbashev@yandex.ru',
      '@truepiero',
      '@truepiero',
    ])
  })
}

test('Компьютер запускает терминал по Enter и остаётся иллюстрацией в классическом виде', async ({
  page,
}) => {
  const home = page.locator('[data-id=home]')
  const classic = page.locator('#classic .computer')

  await button(home, 'Открыть терминал').press('Enter')

  await expect(page.locator('#cmd')).toBeFocused()

  await page.locator('#mode').click()

  await expect(classic.getByRole('img')).toBeVisible()
  await expect(classic.locator('button')).toHaveCount(0)
})

test('Кнопка «Проекты» в профиле открывает окно и переводит в него фокус', async ({ page }) => {
  const home = page.locator('[data-id=home]')

  await button(home, 'Проекты').press('Enter')

  await expect(page.locator('[data-id=projects]')).toBeFocused()
})

test('Enter переводит фокус к каталогу внутри классической страницы', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.locator('#mode').click()
  const view = page.locator('#classic')
  const projects = button(view, 'Проекты')
  const heading = view.getByRole('heading', { name: 'Проекты', exact: true })
  const url = page.url()

  await projects.press('Enter')

  await expect(heading).toBeFocused()
  await expect(heading).toBeInViewport({ ratio: 1 })
  await expect(projects).not.toBeInViewport()
  await expect(page.locator('header button')).toHaveCount(3)
  await expect(page).toHaveURL(url)
})

test('На 320 px переход к открытым подробностям сохраняет фильтры', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.locator('#mode').click()
  const view = page.locator('#classic')
  const projects = button(view, 'Проекты')
  const extensions = button(view, 'Расширения')
  const search = view.getByRole('searchbox')
  await projects.tap()
  await extensions.tap()
  await search.fill('Mockly')
  await button(view, 'Подробнее о Mockly').tap()
  await view.evaluate((el) => el.scrollTo(0, 0))

  await projects.tap()

  const back = view.getByRole('button', { name: 'К проектам' })
  await expect(back).toBeFocused()
  await expect(back).toBeInViewport({ ratio: 1 })
  await expect(view.locator('.expanded h3')).toHaveText('Mockly')

  await back.tap()

  await expect(search).toHaveValue('Mockly')
  await expect(extensions).toHaveAttribute('aria-pressed', 'true')

  await view.evaluate((el) => el.scrollTo(0, el.scrollHeight))

  await expect(button(view, 'Подробнее о Mockly')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
  expect(await view.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

for (const width of [320, 1440]) {
  test(`Поиск выровнен с карточками в обоих режимах при ширине ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const classic of [false, true]) {
      const view = page.locator(classic ? '#classic' : '[data-id=projects]')
      const categories = view.getByRole('group', { name: 'Категории проектов' })
      const buttons = categories.getByRole('button')
      const search = view.getByRole('searchbox', { name: 'Поиск проектов' })

      await page.locator(classic ? '#mode' : 'nav [data-open=projects]').click()
      await buttons.last().press('Tab')

      await expect(search).toBeFocused()
      const field = await search.boundingBox()
      const first = await buttons.first().boundingBox()
      const last = await buttons.last().boundingBox()
      const cards = await view.locator('.cards').boundingBox()
      if (!field || !first || !last || !cards) {
        throw new Error('Не видны поиск, категории или карточки')
      }
      expect(first.x).toBe(cards.x)
      expect(field.x + field.width).toBe(cards.x + cards.width)
      if (width === 320) {
        expect(field.x).toBe(cards.x)
        expect(field.y).toBeGreaterThan(last.y + last.height)
      } else {
        expect(field.x).toBeGreaterThan(last.x + last.width)
        expect(field.y).toBe(first.y)
        expect(field.y).toBe(last.y)
        expect(field.height).toBe(last.height)
      }
    }
  })
}

test('Счётчик реагирует на категорию и поиск, включая пустую выдачу', async ({ page }) => {
  const catalog = page.locator('[data-id=projects]')
  const count = catalog.locator('.result-count[aria-live=polite] .counter')
  const extensions = button(catalog, 'Расширения')
  await page.locator('nav [data-open=projects]').click()
  await expect(count).toHaveText('7')

  await extensions.click()

  await expect(extensions.locator('.highlight')).toBeVisible()
  await expect(count).toHaveText('4')

  await catalog.getByRole('searchbox').fill('Mockly')

  await expect(count).toHaveText('1')

  await catalog.getByRole('searchbox').fill('Holder')

  await expect(count).toHaveText('0')
})

test('Подпись и доля языка выделяются вместе при наведении и с клавиатуры', async ({ page }) => {
  await page.locator('nav [data-open=projects]').click()
  await button(page.locator('[data-id=projects]'), 'Подробнее о Holder').click()
  const report = page.getByRole('article', { name: 'Фронтенд' })
  const segments = report.locator('.bar span')
  const languages = report.getByRole('button')

  await segments.first().hover()

  await expect(languages.first()).toContainClass('active')
  await expect(segments.first()).toContainClass('active')

  await languages.first().press('Tab')

  const second = languages.nth(1)
  await expect(second).toBeFocused()
  await expect(second).toContainClass('active')
  await expect(segments.nth(1)).toContainClass('active')
  await expect(segments.first()).toContainClass('muted')
  await expect(second.locator('span')).toBeVisible()

  await page.keyboard.press('Space')

  await expect(second).toHaveAttribute('aria-pressed', 'true')

  await page.keyboard.press('Escape')

  await expect(second).toHaveAttribute('aria-pressed', 'false')
})

async function openDemo(page: Page, name: string, classic = false) {
  await page.locator(classic ? '#mode' : 'nav [data-open=projects]').click()
  const view = page.locator(classic ? '#classic' : '[data-id=projects] .content')
  const demo = view.locator('.project-demo')
  await button(view, 'Подробнее о ' + name).click()
  await expect(button(demo, 'Попробовать')).toHaveAttribute('aria-expanded', 'false')

  await button(demo, 'Попробовать').click()

  await expect(button(demo, 'Скрыть пример')).toHaveAttribute('aria-expanded', 'true')
  await expect(demo.locator('.panel > div')).toBeVisible()
  for (const area of [demo, view, page.locator('html')]) {
    expect(await area.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  return demo
}

test.describe('Локальные примеры на 320 px', () => {
  test.use({ viewport: { width: 320, height: 568 } })

  test('Restaurant Booking снимает выбор, если стол занят в другое время', async ({ page }) => {
    const demo = await openDemo(page, 'Restaurant Booking')
    const first = demo.getByRole('button', { name: /^Стол 1,/ })
    await expect(demo.getByRole('button', { name: /^Стол 2,/ })).toBeDisabled()

    await first.click()

    await expect(first).toHaveAttribute('aria-pressed', 'true')
    await expect(demo.getByRole('status')).toContainText('Стол 1 · 18:00')

    await button(demo, '19:30').click()

    await expect(first).toBeDisabled()
    await expect(first).toHaveAttribute('aria-pressed', 'false')
    await expect(demo.getByRole('status')).toContainText('Выберите стол')
  })

  test('JSON Everywhere преобразует ввод, сообщает об ошибке и сбрасывает пример', async ({
    page,
  }) => {
    const demo = await openDemo(page, 'JSON Everywhere', true)
    const input = demo.getByLabel('Исходный JSON')
    const example = await input.inputValue()
    const result = demo.getByRole('region', { name: 'Результат' })

    await input.fill('{"price": 25}')

    await expect(result).toContainText('"price": number')

    await button(demo, 'Zod').click()

    await expect(result).toContainText('"price": z.number()')

    await input.fill('{')

    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(demo.getByRole('alert')).toContainText('Некорректный JSON')
    await expect(result).toHaveCount(0)

    await button(demo, 'Сбросить').click()

    await expect(input).toHaveValue(example)
    await expect(result).toContainText('type Result')
    await expect(demo.getByRole('alert')).toHaveCount(0)
  })

  test('Mockly меняет ответ и список файлов, закрытие очищает сценарий', async ({ page }) => {
    const demo = await openDemo(page, 'Mockly')
    const files = demo.getByRole('status')
    const json = demo.locator('pre')
    await expect(files.getByRole('listitem')).toHaveText(['Бриф.pdf', 'Макет.svg', 'Палитра.json'])

    await button(demo, 'Пусто').click()

    await expect(demo.getByText('HTTP 200')).toBeVisible()
    await expect(json).toContainText('"files": []')
    await expect(files).toHaveText('В проекте пока нет файлов.')

    await button(demo, 'Ошибка').press('Enter')

    await expect(demo.getByText('HTTP 503')).toBeVisible()
    await expect(json).toContainText('"error": "Service unavailable"')
    await expect(files).toContainText('Не удалось загрузить файлы')

    await button(demo, 'Скрыть пример').click()

    await expect(json).toHaveCount(0)
    await expect(button(demo, 'Попробовать')).toBeFocused()

    await page.keyboard.press('Enter')

    await expect(button(demo, 'Успех')).toHaveAttribute('aria-pressed', 'true')
    await expect(json).toContainText('Бриф.pdf')
    await expect(files.getByRole('listitem')).toHaveCount(3)
  })

  test('Holder пересчитывает баланс, отклоняет ноль и возвращает фокус в каталог', async ({
    page,
  }) => {
    const demo = await openDemo(page, 'Holder', true)
    const balance = demo.getByRole('status', { name: 'Баланс кассы' })
    const amount = demo.getByLabel('Сумма, ₽')
    await expect(balance).toHaveText('12 500,00 ₽')

    await amount.fill('10,05')
    await amount.press('Enter')

    await expect(balance).toHaveText('12 510,05 ₽')

    await button(demo, 'Расход').click()
    await amount.fill('0')
    await button(demo, 'Применить').click()

    await expect(demo.getByRole('alert')).toContainText('больше нуля')
    await expect(balance).toHaveText('12 510,05 ₽')

    await amount.fill('2.15')
    await button(demo, 'Применить').click()

    await expect(demo.getByRole('alert')).toHaveCount(0)
    await expect(balance).toHaveText('12 507,90 ₽')

    await button(demo, 'Сбросить').click()

    await expect(balance).toHaveText('12 500,00 ₽')
    await expect(button(demo, 'Доход')).toHaveAttribute('aria-pressed', 'true')

    const classic = page.locator('#classic')
    await classic.getByRole('button', { name: 'К проектам' }).click()

    await expect(demo).toHaveCount(0)
    await expect(button(classic, 'Подробнее о Holder')).toBeFocused()
  })
})
