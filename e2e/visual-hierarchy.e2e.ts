import { expect, test } from './fixtures'

test('Док и окна согласованно выделяют текущее приложение', async ({ page }) => {
  const current = page.locator('nav [aria-current="true"]')
  const active = page.locator('#windows > section.active')
  const home = page.locator('nav [data-open=home]')
  const projects = page.locator('nav [data-open=projects]')

  await projects.click()

  await expect(current).toHaveAttribute('data-open', 'projects')
  await expect(active).toHaveAttribute('data-id', 'projects')
  await expect(home).toHaveClass(/\bopen\b/)

  await home.click()

  await expect(current).toHaveAttribute('data-open', 'home')
  await expect(active).toHaveAttribute('data-id', 'home')
  await expect(projects).toHaveClass(/\bopen\b/)
})
