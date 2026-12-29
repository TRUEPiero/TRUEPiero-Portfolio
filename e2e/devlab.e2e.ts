import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'

function openApp(page: Page, id: 'lab' | 'terminal' | 'monitor') {
  return page.locator(`nav [data-open="${id}"]`).click()
}

async function command(page: Page, line: string) {
  const input = page.locator('#cmd')
  await input.fill(line)
  await input.press('Enter')
}

const curl = 'curl /api/about'

test.beforeEach(async ({ page }) => {
  await openApp(page, 'lab')
})

for (const action of ['Назад', 'Сброс']) {
  test(`Обучение блокирует повторный curl, «${action}» отменяет ожидание`, async ({ page }) => {
    const lab = page.locator('.lab')
    const history = page.locator('#history')
    await lab.getByRole('button', { name: 'Пауза' }).click()
    await openApp(page, 'terminal')
    await command(page, curl)
    await command(page, curl)
    await expect(history).toContainText('Занято')
    await expect(history).not.toContainText('200 OK')
    await expect(lab.locator('#send')).toBeDisabled()

    await openApp(page, 'lab')
    await lab.getByRole('button', { name: action }).click()
    await expect(history).toContainText('#1 Симуляция изменена')
    await expect(history).not.toContainText('200 OK')
    await expect(lab.getByRole('button', { name: 'Назад' })).toBeDisabled()
    await expect(lab.locator('#send')).toBeEnabled()
    await openApp(page, 'terminal')
    await command(page, curl)
    await openApp(page, 'lab')
    await lab.getByLabel('Скорость').selectOption({ label: '×10' })
    if (action === 'Назад') {
      await lab.getByRole('button', { name: 'Продолжить' }).click()
    }
    await expect(history).toContainText('#1 200 OK')
    await expect(history).not.toHaveText(/200 OK[\s\S]*200 OK/)
  })
}

test('Два параллельных curl получают ответы, монитор учитывает обе потери до сброса', async ({
  page,
}) => {
  const lab = page.locator('.lab')
  const history = page.locator('#history')
  const dropped = page
    .locator('[data-id="monitor"] .card')
    .filter({ hasText: 'Задач потеряно' })
    .locator('h2')
  await lab.getByRole('button', { name: 'Симуляция' }).click()
  await lab.getByRole('button', { name: 'Пауза' }).click()
  await openApp(page, 'terminal')
  await command(page, 'service queue stop')
  await command(page, curl)
  await command(page, curl)
  await expect(history).toContainText('#2 Пауза')
  await expect(history).not.toContainText('200 OK')

  await openApp(page, 'lab')
  await lab.getByLabel('Скорость').selectOption({ label: '×10' })
  await lab.getByRole('button', { name: 'Продолжить' }).click()
  await expect(history).toContainText('#1 200 OK')
  await expect(history).toContainText('#2 200 OK')
  await openApp(page, 'monitor')
  await expect(dropped).toHaveText('2')
  await openApp(page, 'lab')
  await lab.getByRole('button', { name: 'Сброс' }).click()
  await expect(dropped).toHaveText('0')
})

test('Возврат из классического вида сохраняет ручную паузу', async ({ page }) => {
  const lab = page.locator('.lab')
  await lab.getByRole('button', { name: 'Пауза' }).click()
  await lab.locator('#send').click()
  await page.click('#mode')
  await expect(lab).toBeHidden()
  await page.click('#mode')
  await expect(lab.getByRole('button', { name: 'Продолжить' })).toBeVisible()
  await expect(lab.locator('small').first()).toHaveText('0.00 с')
  await expect(lab.locator('#send')).toBeDisabled()
})

for (const mode of ['сворачивание', 'классический вид']) {
  test(`Часы под нагрузкой останавливаются и возобновляются при смене видимости (${mode})`, async ({
    page,
  }) => {
    const lab = page.locator('.lab')
    const clock = lab.locator('small').first()
    const classic = mode === 'классический вид'
    const toggle = page.locator('#mode')
    await lab.getByRole('button', { name: 'Симуляция' }).click()
    await lab.getByRole('slider', { name: /Нагрузка/ }).press('End')
    await expect(clock).not.toHaveText('0.00 с')

    if (classic) {
      await toggle.click()
    } else {
      await page.locator('[data-id="lab"] [title="Свернуть"]').click()
    }
    await expect(lab).toBeHidden()
    const frozen = await clock.innerText()
    // Проверяем неизменность времени на нескольких кадрах работающего браузера.
    await page.evaluate(async () => {
      for (let frame = 0; frame < 10; frame++) {
        await new Promise<number>((resolve) => requestAnimationFrame(resolve))
      }
    })
    await expect(clock).toHaveText(frozen)
    if (classic) {
      await toggle.click()
    } else {
      await openApp(page, 'lab')
    }
    await expect(lab).toBeVisible()
    await expect(clock).not.toHaveText(frozen)
  })
}
