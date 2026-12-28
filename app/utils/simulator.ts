import { endpoints, type Endpoint } from '../data/endpoints'

export const services = {
  client: 'Браузер',
  cdn: 'CDN',
  gateway: 'Nginx',
  api1: 'API 1',
  api2: 'API 2',
  redis: 'Redis',
  db: 'PostgreSQL',
  queue: 'Очередь',
  worker: 'Worker',
}
export type Service = keyof typeof services
export function createSimulation() {
  return {
    rate: 120,
    delay: 35,
    ttl: 10,
    paused: false,
    seconds: 0,
    queue: 0,
    offline: [] as Service[],
    expiresAt: {} as Partial<Record<Endpoint, number>>,
    nextServer: 0,
    history: [] as number[],
    route: [] as Service[],
    requestNumber: 0,
    trace: 'Отправь запрос или введи curl /api/projects в терминале.',
  }
}
export type Simulation = ReturnType<typeof createSimulation>

export function setService(state: Simulation, id: Service, online: boolean) {
  if (id === 'client') return 'Клиент всегда включён'
  state.offline = state.offline.filter((key) => key !== id)
  if (!online) {
    state.offline.push(id)
    if (id === 'redis') state.expiresAt = {}
  }
  return services[id] + (online ? ' запущен' : ' остановлен')
}

// Фоновый поток моделируем агрегированно. Ручные GET используют отдельный кеш.
export function calculateMetrics(state: Simulation) {
  const offline = (id: Service) => state.offline.includes(id)
  const servers = Number(!offline('api1')) + Number(!offline('api2'))
  const hitRate = offline('redis') ? 0 : state.ttl / (state.ttl + 3)
  const rate = state.paused ? 0 : state.rate
  const accepted = offline('gateway') || offline('cdn') ? 0 : Math.min(servers * 160, rate)
  const databaseRate = Math.round(accepted * (1 - hitRate))
  const capacity = offline('db') ? 0 : 90
  const errors = rate - accepted + Math.max(0, databaseRate - capacity)
  const latency = rate ? Math.round(state.delay + 10 + databaseRate * 0.65 + errors * 0.4) : 0
  return { rate, databaseRate, errors, latency }
}

export function advanceSecond(state: Simulation) {
  const { rate, errors } = calculateMetrics(state)
  state.history.push(rate)
  if (state.history.length > 60) state.history.shift()
  if (state.paused) return
  state.seconds++
  for (const key of Object.keys(state.expiresAt) as Endpoint[]) {
    if ((state.expiresAt[key] ?? 0) <= state.seconds) delete state.expiresAt[key]
  }
  if (!state.offline.includes('queue')) {
    const completed = state.offline.includes('worker') ? 0 : 24
    state.queue = Math.max(0, state.queue + (rate - errors) * 0.1 - completed)
  }
}

export function sendRequest(state: Simulation, key: Endpoint) {
  const online = (id: Service) => !state.offline.includes(id)
  const servers: Service[] = ['api1', 'api2']
  const available = servers.filter(online)
  const server = available[state.nextServer % available.length] ?? 'api1'
  state.nextServer++
  const route: Service[] = ['client', 'cdn', 'gateway', server]
  const hit = online('redis') && (state.expiresAt[key] ?? 0) > state.seconds
  if (online('redis')) route.push('redis')
  if (!hit) route.push('db')

  const failed = route.find((id) => !online(id))
  state.route = failed ? route.slice(0, route.indexOf(failed) + 1) : route
  state.requestNumber++
  let response: string
  if (failed) {
    response = '503 · ' + services[failed] + ' OFF'
  } else {
    if (!hit && online('redis') && state.ttl > 0) state.expiresAt[key] = state.seconds + state.ttl
    const cacheStatus = !online('redis') ? 'BYPASS' : hit ? 'HIT' : 'MISS'
    response = '200 OK · ' + cacheStatus + '\n' + JSON.stringify(endpoints[key], null, 2)
  }
  state.trace =
    'GET /api/' + key + ' · ' + state.route.map((id) => services[id]).join(' → ') + '\n' + response
  return response
}
