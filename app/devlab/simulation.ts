import { endpoints, type Endpoint } from '../data/endpoints'
import { ServiceNode, type Service, services } from './nodes'

type Api = 'api1' | 'api2'
type Phase = 'forward' | 'lookup' | 'read' | 'write' | 'return' | 'job'
type Hop = { from: Service; to: Service; start: number; end: number }

export class Packet {
  phase: Phase = 'forward'
  api: Api = 'api1'
  node: Service = 'client'
  hop?: Hop
  data?: string
  failure?: Service
  reason = 'OFF'
  cache = ''
  log: string[] = []
  route: Service[] = ['client']
  response?: string
  finished?: number

  constructor(
    readonly id: number,
    readonly key: Endpoint,
    readonly started: number,
    readonly manual: boolean,
  ) {}
}

type Event = { at: number; packet: Packet; type: 'arrival' | 'processed' }
type CacheEntry = { data: string; expires: number }
const paths = Object.keys(endpoints) as Endpoint[]

export class Simulation {
  now = 0
  delay = 120
  ttl = 10
  rate = 0
  nodes = new Map((Object.keys(services) as Service[]).map((id) => [id, new ServiceNode(id)]))
  cache = new Map<Endpoint, CacheEntry>()
  active = new Map<number, Packet>()
  requests: Packet[] = []
  sampleId?: number
  history: number[] = []
  completed = 0
  failed = 0
  jobsDone = 0
  private events: Event[] = []
  private lastId = 0
  private nextApi: Api = 'api1'
  private loadStarted = 0
  private generated = 0
  private nextSample = 1000
  private recent: { at: number; elapsed: number; failed: boolean }[] = []
  private reads: number[] = []

  node(id: Service) {
    return this.nodes.get(id)!
  }

  setLoad(rate: number) {
    this.rate = rate
    this.loadStarted = this.now
    this.generated = 0
  }

  private get nextRequest() {
    // Считаем от начала серии, чтобы дробные интервалы не накапливали погрешность.
    if (!this.rate) return Infinity
    return this.loadStarted + ((this.generated + 1) * 1000) / this.rate
  }

  setService(id: Service, online: boolean) {
    const node = this.node(id)
    if (id === 'client') return 'Клиент всегда включён'
    node.online = online
    if (!online && id === 'redis') this.cache.clear()
    if (online && id === 'worker') this.startNext(node)
    return services[id] + (online ? ' запущен' : ' остановлен')
  }

  send(key: Endpoint, manual = true) {
    const packet = new Packet(++this.lastId, key, this.now, manual)
    if (manual) {
      this.requests.unshift(packet)
      this.requests.length = Math.min(30, this.requests.length)
    }
    this.active.set(packet.id, packet)
    this.travel(packet, 'cdn')
    return packet
  }

  private log(packet: Packet, text: string) {
    if (packet.manual) packet.log.push(Math.round(this.now - packet.started) + ' мс  ' + text)
  }

  // События с одинаковой отметкой времени сохраняют порядок поступления.
  private schedule(event: Event) {
    const index = this.events.findIndex((other) => other.at > event.at)
    if (index === -1) this.events.push(event)
    else this.events.splice(index, 0, event)
  }

  private travel(packet: Packet, to: Service) {
    if (packet.phase !== 'job') packet.route.push(to)
    const end = this.now + this.delay
    packet.hop = { from: packet.node, to, start: this.now, end }
    this.log(packet, services[packet.node] + ' → ' + services[to])
    this.schedule({ at: end, packet, type: 'arrival' })
  }

  private arrive(packet: Packet) {
    packet.node = packet.hop!.to
    packet.hop = undefined
    if (packet.node === 'client') return this.finish(packet)
    const node = this.node(packet.node)
    if (!node.online && node.id !== 'worker') return this.unavailable(packet)
    if (node.waiting.length >= 64) return this.unavailable(packet, 'Очередь заполнена')
    if (node.current || !node.online) this.log(packet, services[node.id] + ' · очередь')
    node.waiting.push(packet)
    this.startNext(node)
  }

  private startNext(node: ServiceNode) {
    if (node.current || (!node.online && node.id === 'worker')) return
    const packet = node.waiting.shift()
    if (!packet) return
    node.current = packet
    this.log(packet, services[node.id] + ' · обработка')
    this.schedule({ at: this.now + node.duration, packet, type: 'processed' })
  }

  private processed(packet: Packet) {
    const node = this.node(packet.node)
    node.current = undefined
    if (!node.online && node.id === 'worker') node.waiting.unshift(packet)
    else if (!node.online) this.unavailable(packet)
    else this.dispatch(packet)
    this.startNext(node)
  }

  private unavailable(packet: Packet, reason = 'OFF') {
    this.log(packet, services[packet.node] + ' · ' + reason)
    if (packet.phase === 'job') {
      this.active.delete(packet.id)
      return
    }
    if (packet.node === 'redis') {
      packet.cache = 'BYPASS'
      return this.travel(packet, packet.api)
    }
    if (!packet.failure) {
      packet.failure = packet.node
      packet.reason = reason
    }
    this.respond(packet)
  }

  private respond(packet: Packet) {
    packet.phase = 'return'
    const upstream: Record<Service, Service> = {
      client: 'client',
      cdn: 'client',
      gateway: 'cdn',
      api1: 'gateway',
      api2: 'gateway',
      redis: packet.api,
      db: packet.api,
      queue: packet.api,
      worker: 'queue',
    }
    this.travel(packet, upstream[packet.node])
  }

  private dispatch(packet: Packet) {
    if (packet.phase === 'return') return this.respond(packet)
    switch (packet.node) {
      case 'cdn':
        return this.travel(packet, 'gateway')
      case 'gateway': {
        const alternate = this.nextApi === 'api1' ? 'api2' : 'api1'
        packet.api = this.node(this.nextApi).online ? this.nextApi : alternate
        if (!this.node(packet.api).online) return this.unavailable(packet, 'Нет доступных API')
        this.nextApi = packet.api === 'api1' ? 'api2' : 'api1'
        return this.travel(packet, packet.api)
      }
      case 'api1':
      case 'api2':
        return this.handleApi(packet)
      case 'redis': {
        if (packet.phase === 'write') {
          if (this.ttl)
            this.cache.set(packet.key, { data: packet.data!, expires: this.now + this.ttl * 1000 })
          this.log(packet, 'Redis · запись')
        } else {
          packet.data = this.cache.get(packet.key)?.data
          packet.cache = packet.data ? 'HIT' : 'MISS'
          this.log(packet, 'Redis · ' + packet.cache)
        }
        return this.travel(packet, packet.api)
      }
      case 'db':
        this.reads.push(this.now)
        packet.data = JSON.stringify(endpoints[packet.key], null, 2)
        return this.travel(packet, packet.api)
      case 'queue':
        return this.travel(packet, 'worker')
      case 'worker':
        this.jobsDone++
        this.active.delete(packet.id)
    }
  }

  private handleApi(packet: Packet) {
    if (packet.phase === 'forward' && this.node('redis').online) {
      packet.phase = 'lookup'
      return this.travel(packet, 'redis')
    }
    if (!packet.data) {
      packet.cache ||= 'BYPASS'
      packet.phase = 'read'
      return this.travel(packet, 'db')
    }
    if (packet.phase === 'read' && this.ttl && this.node('redis').online) {
      packet.phase = 'write'
      return this.travel(packet, 'redis')
    }
    // Запись события аналитики идёт независимо от доставки HTTP-ответа.
    const job = new Packet(++this.lastId, packet.key, this.now, false)
    job.node = packet.api
    job.phase = 'job'
    this.active.set(job.id, job)
    this.travel(job, 'queue')
    this.respond(packet)
  }

  private finish(packet: Packet) {
    this.active.delete(packet.id)
    this.completed++
    if (packet.failure) this.failed++
    packet.finished = this.now
    packet.response = packet.failure
      ? '503 · ' + services[packet.failure] + ' ' + packet.reason
      : '200 OK · ' + packet.cache + '\n' + packet.data
    this.log(packet, packet.failure ? 'Клиент получил 503' : 'Клиент получил 200 OK')
    this.recent.push({ at: this.now, elapsed: this.now - packet.started, failed: !!packet.failure })
  }

  get metrics() {
    const rate = this.recent.length
    const total = this.recent.reduce((sum, item) => sum + item.elapsed, 0)
    return {
      rate,
      latency: rate ? Math.round(total / rate) : 0,
      databaseRate: this.reads.length,
      errors: this.recent.filter((item) => item.failed).length,
    }
  }

  get nextEvent() {
    return Math.min(this.events[0]?.at ?? Infinity, this.nextRequest, this.nextSample)
  }

  private moveClock(time: number) {
    this.now = time
    for (const [key, item] of this.cache) if (item.expires <= time) this.cache.delete(key)
    while (this.recent.length && this.recent[0]!.at <= time - 1000) this.recent.shift()
    while (this.reads.length && this.reads[0]! <= time - 1000) this.reads.shift()
  }

  advance(milliseconds: number) {
    const target = this.now + milliseconds
    while (this.nextEvent <= target) {
      this.moveClock(this.nextEvent)
      if (this.events[0]?.at === this.now) {
        const { packet, type } = this.events.shift()!
        if (type === 'arrival') this.arrive(packet)
        else this.processed(packet)
      } else if (this.nextRequest === this.now) {
        const request = this.send(paths[this.generated % paths.length]!, false)
        if (this.sampleId === undefined || !this.active.has(this.sampleId))
          this.sampleId = request.id
        this.generated++
      } else {
        this.history.push(this.metrics.rate)
        if (this.history.length > 60) this.history.shift()
        this.nextSample += 1000
      }
    }
    this.moveClock(target)
  }
}
