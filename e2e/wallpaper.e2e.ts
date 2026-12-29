import { expect, test } from './fixtures'

test('Волна движется только на видимом рабочем столе без ограничения движения', async ({
  page,
}) => {
  // Сравниваем пиксели самой сетки, независимо от окон поверх неё.
  const canvas = page.locator('canvas')
  const moving = () =>
    canvas.evaluate(async (element: HTMLCanvasElement) => {
      const sample = () =>
        element.getContext('2d')!.getImageData(0, 0, element.width, element.height).data
      const before = sample()
      for (let i = 0; i < 10; i++) {
        await new Promise<number>((resolve) => requestAnimationFrame(resolve))
      }
      const after = sample()
      return before.some((value, index) => value !== after[index])
    })

  await expect.poll(moving).toBe(false)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(moving).toBe(true)
  await page.click('#mode')
  await expect(page.locator('#classic')).toBeVisible()
  expect(await moving()).toBe(false)
  await page.click('#mode')
  await expect.poll(moving).toBe(true)

  // Эмулируем visibilitychange, сохраняя кадры браузера для измерения.
  for (const hidden of [true, false]) {
    await page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
    await expect.poll(moving).toBe(!hidden)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(moving).toBe(false)
})
