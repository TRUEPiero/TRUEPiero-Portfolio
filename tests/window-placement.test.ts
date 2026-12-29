import { expect, test } from 'bun:test'
import { splitWindows } from '../app/utils/window-placement'

test('Обе стороны делят нечётную ширину по одной границе', () => {
  expect(splitWindows(761, 380.5)).toEqual({
    left: { x: 0, width: 381 },
    right: { x: 381, width: 380 },
  })
})

test('Граница оставляет минимум 360 px с обеих сторон', () => {
  for (const width of [761, 800, 1441]) {
    for (const edge of [-100, 371.6, width + 100]) {
      const { left, right } = splitWindows(width, edge)
      expect(left.width).toBeGreaterThanOrEqual(360)
      expect(right.width).toBeGreaterThanOrEqual(360)
      expect(left.width).toBe(right.x)
      expect(right.x + right.width).toBe(width)
    }
  }
})
