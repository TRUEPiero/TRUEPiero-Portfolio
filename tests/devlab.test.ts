import { test, expect } from 'bun:test'
import { Simulation, type Packet } from '../app/devlab/simulation'
import { visiblePacket } from '../app/devlab/guide'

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
  for (let steps = 0; steps < 100 && !request.response; steps++) {
    engine.advance(engine.nextEvent - engine.now)
  }
  expect(request.response).toBeDefined()
  return request.response!
}

test('Ответ публикуется только при возвращении пакета клиенту', () => {
  const sim = new Simulation()
  const packet = sim.send('projects')
  while (packet.hop?.to !== 'client') sim.advance(sim.nextEvent - sim.now)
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
  deliver(sim, sim.send('skills'))
  sim.setService('db', false)
  expect(deliver(sim, sim.send('skills'))).toContain('HIT')
  expect(deliver(sim, sim.send('projects'))).toContain('503')
  sim.advance(10000)
  expect(deliver(sim, sim.send('skills'))).toContain('503')
})

test('Без Redis запрос читает данные из БД', () => {
  const sim = new Simulation()
  sim.setService('redis', false)
  expect(deliver(sim, sim.send('about'))).toContain('BYPASS')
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
  expect(deliver(sim, sim.send('about'))).toContain('503')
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
