import { expect, test } from './fixtures'

for (const classic of [false, true]) {
  const mode = classic ? 'классический вид' : 'окно'
  test('Подсветка следует за мышью по рамке карточки — ' + mode, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.locator(classic ? '#mode' : 'nav [data-open=projects]').click()
    const view = page.locator(classic ? '#classic' : '[data-id=projects]')
    await expect(view).toHaveCSS('transform', 'none')
    const card = view.locator('.card').first()
    const edge = () => card.evaluate((el) => el.style.getPropertyValue('--edge-point'))
    const border = () => card.evaluate((el) => getComputedStyle(el, '::after').backgroundImage)
    await card.scrollIntoViewIfNeeded()

    await card.hover({ position: { x: 8, y: 100 } })

    expect(await border()).toContain('radial-gradient')
    expect(await edge()).toMatch(/^0px /)

    await card.hover({ position: { x: 100, y: 8 } })

    expect(await edge()).toMatch(/ 0px$/)

    await page.locator('#mode').hover()

    expect(await edge()).toBe('')
    expect(await border()).toBe('none')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await card.hover({ position: { x: 8, y: 100 } })

    expect(await edge()).toBe('')
    expect(await border()).toBe('none')
  })
}
