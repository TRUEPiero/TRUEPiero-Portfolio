import {
  computed,
  getCurrentInstance,
  inject,
  onMounted,
  ref,
  shallowRef,
  triggerRef,
  watch,
} from 'vue'

import { Simulation } from './simulation'

import type { InjectionKey, Ref, WatchHandle } from 'vue'
import type { Endpoint } from '../data/endpoints'
import type { Service } from './nodes'
import type { Packet } from './simulation'

type FrameClock = Pick<Window, 'requestAnimationFrame' | 'cancelAnimationFrame'>

const MAX_SNAPSHOTS = 30
const SNAPSHOT_INTERVAL_MS = 1000
const MAX_FRAME_DELTA_MS = 100
const IDLE_REFRESH_INTERVAL_MS = 250
const LEARNING_SPEED = 0.1

export function createLab(visible: Readonly<Ref<boolean>> = ref(true), clock?: FrameClock) {
  // Очередь событий не нуждается в Vue-прокси. Интерфейс обновляем раз за кадр.
  const state = shallowRef(new Simulation())
  const paused = ref(false)
  const speed = ref(LEARNING_SPEED)
  const learning = ref(true)
  const showTraffic = ref(true)
  const selectedId = ref<number>()
  const generation = ref(0)
  const snapshots: Simulation[] = []
  const canRewind = ref(false)
  const canSend = computed(() => {
    if (!learning.value) {
      return true
    }
    // Активный запрос может уже не помещаться в историю.
    for (const packet of state.value.active.values()) {
      if (packet.manual) {
        return false
      }
    }
    return true
  })

  function refresh(): void {
    triggerRef(state)
  }

  function checkpoint() {
    snapshots.push(structuredClone(state.value))
    if (snapshots.length > MAX_SNAPSHOTS) {
      snapshots.shift()
    }
    canRewind.value = true
  }

  function rewind(): void {
    const snapshot = snapshots.pop()
    if (!snapshot) {
      return
    }
    paused.value = true
    // Данные снимка включают общие ссылки на пакеты в узлах и событиях.
    state.value = Object.assign(new Simulation(), snapshot)
    if (learning.value) {
      state.value.setLoad(0)
    }
    selectedId.value = state.value.requests[0]?.id
    canRewind.value = snapshots.length > 0
    generation.value++
  }

  function step(): void {
    paused.value = true
    checkpoint()
    state.value.advance(state.value.nextEvent - state.value.now)
    refresh()
  }

  function tick(deltaMs: number, shouldRefreshIdle: boolean) {
    const engine = state.value
    const isBusy = engine.active.size > 0 || engine.rate > 0
    if (!isBusy && engine.now === 0) {
      return
    }
    const lastSnapshotMs = snapshots.at(-1)?.now ?? 0
    if (isBusy && engine.now - lastSnapshotMs >= SNAPSHOT_INTERVAL_MS) {
      checkpoint()
    }
    engine.advance(deltaMs * speed.value)
    if (isBusy || shouldRefreshIdle) {
      refresh()
    }
  }

  function reset(): void {
    state.value = new Simulation()
    snapshots.length = 0
    selectedId.value = undefined
    canRewind.value = false
    paused.value = false
    speed.value = learning.value ? LEARNING_SPEED : 1
    generation.value++
  }

  function send(key: Endpoint): Packet | undefined {
    if (!canSend.value) {
      return
    }
    checkpoint()
    const packet = state.value.send(key)
    selectedId.value = packet.id
    refresh()
    return packet
  }

  function service(id: Service, online: boolean): string {
    checkpoint()
    const message = state.value.setService(id, online)
    refresh()
    return message
  }

  function waitForResponse(packet: Packet, done: (response?: string) => void): WatchHandle {
    const sentGeneration = generation.value
    const stop = watch([state, generation], () => {
      // Откат и сброс отменяют даже ответ, уже поставленный в очередь обновлений Vue.
      const isCancelled = generation.value !== sentGeneration
      if (!isCancelled && !packet.response) {
        return
      }
      stop()
      done(isCancelled ? undefined : packet.response)
    })
    return stop
  }

  const isMounted = ref(!getCurrentInstance())
  if (!isMounted.value) {
    onMounted(() => {
      isMounted.value = true
    })
  }
  const frames = clock ?? (typeof window !== 'undefined' ? window : undefined)
  if (frames) {
    watch(
      () => isMounted.value && visible.value && !paused.value,
      (isRunning, _, onCleanup) => {
        if (!isRunning) {
          return
        }
        // Первый кадр после возврата не учитывает время, проведённое в скрытом окне.
        let previousMs: number | undefined
        let lastRefreshMs = 0
        const animate = (timeMs: number) => {
          frameId = frames.requestAnimationFrame(animate)
          const deltaMs =
            previousMs === undefined ? 0 : Math.min(timeMs - previousMs, MAX_FRAME_DELTA_MS)
          previousMs = timeMs
          const shouldRefreshIdle = timeMs - lastRefreshMs >= IDLE_REFRESH_INTERVAL_MS
          if (shouldRefreshIdle) {
            lastRefreshMs = timeMs
          }
          tick(deltaMs, shouldRefreshIdle)
        }
        let frameId = frames.requestAnimationFrame(animate)
        onCleanup(() => frames.cancelAnimationFrame(frameId))
      },
      { immediate: true, flush: 'sync' },
    )
  }
  return {
    state,
    learning,
    showTraffic,
    paused,
    speed,
    selectedId,
    generation,
    canRewind,
    canSend,
    waitForResponse,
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

export function useLab(): LabSession {
  const session = inject(labKey)
  if (!session) {
    throw new Error('DevLab session is missing')
  }
  return session
}
