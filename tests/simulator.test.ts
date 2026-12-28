import { test, expect } from 'bun:test'
import {
  advanceSecond,
  calculateMetrics,
  createSimulation,
  sendRequest,
  setService,
} from '../app/utils/simulator'

test('Кеш разделяет маршруты и истекает по времени симулятора', () => {
  const state = createSimulation()
  state.ttl = 1
  expect(sendRequest(state, 'projects')).toContain('MISS')
  expect(sendRequest(state, 'skills')).toContain('MISS')
  state.paused = true
  advanceSecond(state)
  expect(sendRequest(state, 'projects')).toContain('HIT')
  state.paused = false
  advanceSecond(state)
  expect(sendRequest(state, 'projects')).toContain('MISS')
})

test('Отключение Redis очищает кеш и увеличивает нагрузку на БД', () => {
  const state = createSimulation()
  const initial = calculateMetrics(state)
  sendRequest(state, 'about')
  setService(state, 'redis', false)
  expect(calculateMetrics(state).databaseRate).toBeGreaterThan(initial.databaseRate)
  expect(sendRequest(state, 'about')).toContain('BYPASS')
  setService(state, 'redis', true)
  expect(sendRequest(state, 'about')).toContain('MISS')
})

test('При отказе базы остаётся доступен только закешированный ответ', () => {
  const state = createSimulation()
  sendRequest(state, 'skills')
  setService(state, 'db', false)
  expect(sendRequest(state, 'skills')).toContain('200 OK')
  expect(sendRequest(state, 'projects')).toContain('503')
  setService(state, 'db', true)
  expect(sendRequest(state, 'projects')).toContain('MISS')
})

test('Балансировщик чередует серверы и пропускает отключённый', () => {
  const state = createSimulation()
  sendRequest(state, 'projects')
  expect(state.route).toContain('api1')
  sendRequest(state, 'projects')
  expect(state.route).toContain('api2')
  setService(state, 'api1', false)
  sendRequest(state, 'projects')
  expect(state.route).toContain('api2')
  setService(state, 'api2', false)
  expect(sendRequest(state, 'projects')).toContain('503')
  expect(calculateMetrics(state).errors).toBe(state.rate)
})

test('Очередь накапливается при остановке обработчика', () => {
  const state = createSimulation()
  setService(state, 'worker', false)
  advanceSecond(state)
  expect(state.queue).toBeGreaterThan(0)
  setService(state, 'worker', true)
  advanceSecond(state)
  expect(state.queue).toBe(0)
})
