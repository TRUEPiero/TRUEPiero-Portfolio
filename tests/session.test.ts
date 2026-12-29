import { ok } from 'node:assert/strict'

import { expect, test } from 'bun:test'
import { effectScope, nextTick, ref } from 'vue'

import { createLab } from '../app/devlab/session'

const REQUEST_HISTORY_LIMIT = 30
const SNAPSHOT_LIMIT = 30
const MAX_DELIVERY_STEPS = 100
const DELIVERY_TIMEOUT_MS = 10_000

test('отказ в обучении не создаёт запрос или снимок', () => {
  const lab = createLab()
  const first = lab.send('projects')
  ok(first, 'Первый запрос должен быть принят')
  expect(lab.send('skills')).toBeUndefined()
  expect(lab.state.value.requests).toEqual([first])
  lab.rewind()
  expect(lab.state.value.requests).toHaveLength(0)
  expect(lab.canRewind.value).toBe(false)
})

test('обучение учитывает ручной запрос за пределами истории и пропускает фоновые', () => {
  const lab = createLab()
  const engine = lab.state.value
  lab.learning.value = false
  engine.delay = 500
  const oldest = lab.send('projects')
  ok(oldest, 'Первый запрос должен быть принят')
  engine.delay = 20
  lab.service('cdn', false)
  for (let i = 0; i < REQUEST_HISTORY_LIMIT; i++) {
    lab.send('skills')
  }
  engine.advance(100)
  expect(engine.requests).toHaveLength(REQUEST_HISTORY_LIMIT)
  expect(engine.requests.every((packet) => packet.response)).toBe(true)
  expect(engine.active.has(oldest.id)).toBe(true)
  lab.learning.value = true
  expect(lab.send('about')).toBeUndefined()
  engine.advance(500)
  engine.send('skills', false)
  lab.refresh()
  expect(lab.send('about')).toBeDefined()
})

test('результат доступен только после доставки клиенту', async () => {
  const lab = createLab()
  const packet = lab.send('projects')
  ok(packet, 'Запрос должен быть принят')
  const results: Array<string | undefined> = []
  lab.waitForResponse(packet, (result) => results.push(result))
  for (let i = 0; i < MAX_DELIVERY_STEPS && packet.hop?.to !== 'client'; i++) {
    lab.step()
  }
  expect(packet.hop?.to).toBe('client')
  await nextTick()
  expect(results).toHaveLength(0)
  while (!packet.response && lab.state.value.now < DELIVERY_TIMEOUT_MS) {
    lab.step()
  }
  await nextTick()
  expect(packet.response).toBeTruthy()
  expect(results).toEqual([packet.response])
})

for (const action of ['rewind', 'reset'] as const) {
  test(`${action} отменяет даже ответ, ожидающий обновления Vue`, async () => {
    const lab = createLab()
    const packet = lab.send('about')
    ok(packet, 'Запрос должен быть принят')
    const results: Array<string | undefined> = []
    lab.waitForResponse(packet, (result) => results.push(result))
    lab.state.value.advance(DELIVERY_TIMEOUT_MS)
    lab.refresh()
    expect(packet.response).toBeTruthy()
    lab[action]()
    await nextTick()
    lab.send('about')
    lab.state.value.advance(DELIVERY_TIMEOUT_MS)
    lab.refresh()
    await nextTick()
    expect(results).toEqual([undefined])
  })
}

test('30 откатов после 31 шага возвращают первый шаг на паузе', () => {
  const lab = createLab()
  lab.step()
  const firstStepMs = lab.state.value.now
  for (let i = 0; i < SNAPSHOT_LIMIT; i++) {
    lab.step()
  }
  for (let i = 0; i < SNAPSHOT_LIMIT; i++) {
    lab.rewind()
  }
  expect(lab.state.value.now).toBe(firstStepMs)
  expect(lab.paused.value).toBe(true)
  expect(lab.canRewind.value).toBe(false)
  lab.step()
  lab.reset()
  expect(lab.canRewind.value).toBe(false)
  expect(lab.state.value.now).toBe(0)
})

test('скрытие и пауза отменяют кадры, возврат начинает новый отсчёт', () => {
  const visible = ref(false)
  const frames = new Map<number, FrameRequestCallback>()
  let frameId = 0
  const clock = {
    requestAnimationFrame(callback: FrameRequestCallback) {
      frameId++
      frames.set(frameId, callback)
      return frameId
    },
    cancelAnimationFrame(key: number) {
      frames.delete(key)
    },
  }

  function frame(timeMs: number) {
    expect(frames.size).toBe(1)
    const callback = frames.get(frameId)
    ok(callback, 'Ожидался запланированный кадр')
    frames.delete(frameId)
    callback(timeMs)
  }

  const scope = effectScope()
  const lab = scope.run(() => createLab(visible, clock))
  ok(lab, 'Сессия должна создаваться в активной области Vue')
  lab.speed.value = 1
  lab.send('about')
  expect(frames.size).toBe(0)
  visible.value = true
  frame(0)
  frame(20)
  visible.value = false
  expect(frames.size).toBe(0)
  visible.value = true
  frame(9000)
  expect(lab.state.value.now).toBe(20)
  lab.paused.value = true
  expect(frames.size).toBe(0)
  visible.value = false
  visible.value = true
  expect(frames.size).toBe(0)
  lab.paused.value = false
  frame(15000)
  frame(15020)
  expect(lab.state.value.now).toBe(40)
  scope.stop()
  expect(frames.size).toBe(0)
})
