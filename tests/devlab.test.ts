import { ok } from 'node:assert/strict'

import { expect, test } from 'bun:test'

import { visiblePacket } from '../app/devlab/guide'
import { Simulation } from '../app/devlab/simulation'

import type { Packet } from '../app/devlab/simulation'

const WORKER_QUEUE_LIMIT = 64
const MAX_DELIVERY_STEPS = 100

test('Worker сохраняет текущее задание и 64 ожидающих при повторных остановках', () => {
  const sim = new Simulation()
  sim.delay = 0
  sim.ttl = 60
  const worker = sim.node('worker')
  sim.setService('worker', false)
  for (let i = 0; i < WORKER_QUEUE_LIMIT; i++) {
    sim.send('skills')
    sim.advance(500)
  }
  expect(worker.waiting).toHaveLength(WORKER_QUEUE_LIMIT)
  expect(sim.jobsDropped).toBe(0)
  const first = worker.waiting[0]
  ok(first, 'В очереди должно быть первое задание')
  sim.setService('worker', true)
  expect(worker.waiting).toHaveLength(WORKER_QUEUE_LIMIT - 1)
  sim.send('skills')
  sim.advance(worker.duration - 1)
  expect(worker.waiting).toHaveLength(WORKER_QUEUE_LIMIT)
  const pending = [...worker.waiting]

  sim.setService('worker', false)
  sim.send('skills')
  sim.advance(500)
  expect(worker.current).toBe(first)
  expect(worker.waiting).toHaveLength(WORKER_QUEUE_LIMIT)
  expect(sim.jobsDropped).toBe(1)
  expect(sim.completed).toBe(WORKER_QUEUE_LIMIT + 2)
  expect(sim.failed).toBe(0)
  expect(sim.active.size).toBe(WORKER_QUEUE_LIMIT + 1)

  sim.setService('worker', true)
  sim.advance(10)
  sim.setService('worker', false)
  sim.setService('worker', true)
  sim.setService('worker', true)
  sim.advance(worker.duration - 1)
  expect(sim.jobsDone).toBe(0)
  expect(worker.current).toBe(first)
  expect(worker.waiting).toHaveLength(WORKER_QUEUE_LIMIT)
  sim.advance(1)
  expect(sim.active.has(first.id)).toBe(false)
  expect(sim.jobsDone).toBe(1)
  for (const job of pending) {
    expect(worker.current).toBe(job)
    sim.advance(worker.duration)
  }
  sim.advance(1000)
  expect(sim.jobsDone).toBe(WORKER_QUEUE_LIMIT + 1)
  expect(sim.jobsDropped).toBe(1)
  expect(sim.active.size).toBe(0)
})

test('Отключённая очередь теряет по одному заданию на успешный запрос', () => {
  const sim = new Simulation()
  sim.setService('queue', false)
  const skills = sim.send('skills')
  expect(deliver(sim, skills)).toContain('200 OK')
  const about = sim.send('about')
  expect(deliver(sim, about)).toContain('200 OK')
  sim.setService('queue', true)
  sim.advance(3000)
  expect(sim.jobsDropped).toBe(2)
  expect(sim.jobsDone).toBe(0)
  expect(sim.failed).toBe(0)
  expect(sim.active.size).toBe(0)
})

test('Под нагрузкой схема ведёт один запрос и отдаёт приоритет ручному', () => {
  const sim = new Simulation()
  sim.setLoad(60)
  sim.advance(100)
  const sample = visiblePacket(sim, undefined, true)
  expect(sample).toBeDefined()
  sim.advance(100)
  expect(visiblePacket(sim, undefined, true)).toBe(sample)
  expect(visiblePacket(sim, undefined, false)).toBeUndefined()
  const manual = sim.send('skills')
  expect(visiblePacket(sim, manual.id, true)).toBe(manual)
  expect(visiblePacket(sim, manual.id, false)).toBe(manual)
  expect(sim.active.size).toBeGreaterThan(1)
})

test('При перегрузке учитываются все запросы, включая отказы', () => {
  const sim = new Simulation()
  sim.setLoad(60)
  sim.advance(30_000)
  expect(sim.failed).toBeGreaterThan(0)
  sim.setLoad(0)
  sim.advance(60_000)
  expect(sim.completed).toBe(1800)
  expect(sim.active.size).toBe(0)
})

function deliver(engine: Simulation, request: Packet) {
  for (let steps = 0; steps < MAX_DELIVERY_STEPS && !request.response; steps++) {
    engine.advance(engine.nextEvent - engine.now)
  }
  ok(request.response !== undefined, 'Ответ не доставлен за отведённое число шагов')
  return request.response
}

test('Ответ публикуется только при возвращении пакета клиенту', () => {
  const sim = new Simulation()
  const packet = sim.send('projects')
  for (let step = 0; step < MAX_DELIVERY_STEPS && packet.hop?.to !== 'client'; step++) {
    sim.advance(sim.nextEvent - sim.now)
  }
  ok(packet.hop?.to === 'client', 'Пакет должен направляться к клиенту')
  sim.advance(packet.hop.end - sim.now - 1)
  expect(packet.response).toBeUndefined()
  expect(sim.completed).toBe(0)
  sim.advance(1)
  expect(packet.response).toContain('200 OK · MISS')
  expect(sim.completed).toBe(1)
  expect(sim.metrics.rate).toBe(1)
  expect(sim.metrics.latency).toBe(sim.now)
})

test('Отключение базы в пути меняет исход уже отправленного запроса', () => {
  const sim = new Simulation()
  const packet = sim.send('about')
  sim.advance(300)
  sim.setService('db', false)
  expect(deliver(sim, packet)).toContain('503')
  expect(sim.failed).toBe(1)
  expect(sim.cache.size).toBe(0)
})

test('Redis отдаёт записанные данные без БД до истечения TTL', () => {
  const sim = new Simulation()
  const initial = sim.send('skills')
  deliver(sim, initial)
  sim.setService('db', false)
  const cached = sim.send('skills')
  expect(deliver(sim, cached)).toContain('HIT')
  const uncached = sim.send('projects')
  expect(deliver(sim, uncached)).toContain('503')
  sim.advance(10_000)
  const expired = sim.send('skills')
  expect(deliver(sim, expired)).toContain('503')
})

test('Без Redis запрос читает данные из БД', () => {
  const sim = new Simulation()
  sim.setService('redis', false)
  const request = sim.send('about')
  expect(deliver(sim, request)).toContain('BYPASS')
  expect(sim.cache.size).toBe(0)
})

test('Балансировка и очередь обрабатывают параллельные запросы', () => {
  const sim = new Simulation()
  const first = sim.send('about')
  const second = sim.send('projects')
  sim.advance(sim.delay)
  expect(sim.node('cdn').waiting.length).toBe(1)
  sim.advance(4000)
  expect(first.api).not.toBe(second.api)
  expect(sim.completed).toBe(2)
  sim.setService('api1', false)
  const third = sim.send('skills')
  deliver(sim, third)
  expect(third.api).toBe('api2')
  sim.setService('api2', false)
  const unavailable = sim.send('about')
  expect(deliver(sim, unavailable)).toContain('503')
})

test('Остановленный worker сохраняет задания до запуска', () => {
  const sim = new Simulation()
  sim.setService('worker', false)
  sim.send('about')
  sim.advance(3000)
  expect(sim.node('worker').waiting).toHaveLength(1)
  sim.setService('worker', true)
  sim.advance(200)
  expect(sim.jobsDone).toBe(1)
})

test('Генератор проходит через те же сервисы и счётчики', () => {
  const sim = new Simulation()
  sim.setLoad(10)
  sim.advance(1000)
  expect(sim.active.size).toBe(10)
  expect(sim.metrics.rate).toBe(0)
  sim.setLoad(0)
  sim.advance(5000)
  expect(sim.completed).toBe(10)
  expect(sim.active.size).toBe(0)
  expect(sim.metrics.rate).toBe(0)
})
