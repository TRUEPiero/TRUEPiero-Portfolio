import { expect, test as base, type Page } from '@playwright/test'

export { expect }

export async function waitForDesktop(page: Page) {
  // Часы заполняются только после подключения обработчиков Vue.
  await expect(page.locator('header time')).toHaveText(/\d{2}:\d{2}/)
}

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(message.text())
      }
    })
    page.on('response', (response) => {
      if (response.status() >= 400) {
        errors.push(response.status() + ' ' + response.url())
      }
    })

    await page.goto('./')
    await waitForDesktop(page)
    await use(page)
    expect(errors, 'Ошибки страницы, консоли и HTTP').toEqual([])
  },
})
