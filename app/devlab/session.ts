import { inject, onMounted, onUnmounted, ref, shallowRef, triggerRef, type InjectionKey } from 'vue'
import { Simulation } from './simulation'
import type { Endpoint } from '../data/endpoints'
import type { Service } from './nodes'

export function createLab() {
  // Очередь событий не нуждается в Vue-прокси. Интерфейс обновляем раз за кадр.
  const state = shallowRef(new Simulation())
  const paused = ref(false)
  const speed = ref(0.1)
  const learning = ref(true)
  const showTraffic = ref(true)
  const selectedId = ref<number>()
  const generation = ref(0)
  const snapshots: Simulation[] = []
  const canRewind = ref(false)
  let frame = 0
  let previous = 0
  let lastRefresh = 0

  function refresh() {
    triggerRef(state)
  }
  function checkpoint() {
    snapshots.push(structuredClone(state.value))
    if (snapshots.length > 30) snapshots.shift()
    canRewind.value = true
  }
  function rewind() {
    const snapshot = snapshots.pop()
    if (!snapshot) return
    paused.value = true
    // Данные снимка включают общие ссылки на пакеты в узлах и событиях.
    state.value = Object.assign(new Simulation(), snapshot)
    if (learning.value) state.value.setLoad(0)
    selectedId.value = state.value.requests[0]?.id
    canRewind.value = snapshots.length > 0
    generation.value++
  }
  function step() {
    paused.value = true
    checkpoint()
    state.value.advance(state.value.nextEvent - state.value.now)
    refresh()
  }
  function tick(time: number) {
    const delta = previous ? Math.min(time - previous, 100) : 0
    previous = time
    const engine = state.value
    if (!paused.value && (engine.now > 0 || engine.active.size || engine.rate)) {
      const busy = engine.active.size > 0 || engine.rate > 0
      if (busy && engine.now - (snapshots.at(-1)?.now ?? 0) >= 1000) checkpoint()
      engine.advance(delta * speed.value)
      if (busy || time - lastRefresh >= 250) {
        lastRefresh = time
        refresh()
      }
    }
    frame = requestAnimationFrame(tick)
  }
  function reset() {
    state.value = new Simulation()
    snapshots.length = 0
    selectedId.value = undefined
    canRewind.value = false
    paused.value = false
    speed.value = learning.value ? 0.1 : 1
    generation.value++
  }
  function send(key: Endpoint) {
    checkpoint()
    const packet = state.value.send(key)
    selectedId.value = packet.id
    refresh()
    return packet
  }
  function service(id: Service, online: boolean) {
    checkpoint()
    const message = state.value.setService(id, online)
    refresh()
    return message
  }
  onMounted(() => (frame = requestAnimationFrame(tick)))
  onUnmounted(() => cancelAnimationFrame(frame))
  return {
    state,
    learning,
    showTraffic,
    paused,
    speed,
    selectedId,
    generation,
    canRewind,
    refresh,
    rewind,
    step,
    reset,
    send,
    service,
  }
}

export type LabSession = ReturnType<typeof createLab>
export const labKey: InjectionKey<LabSession> = Symbol('DevLab')
export function useLab() {
  const session = inject(labKey)
  if (!session) throw new Error('DevLab session is missing')
  return session
}
