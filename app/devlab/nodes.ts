import type { Packet } from './simulation'

export const MAX_WAITING_PACKETS = 64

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

const PROCESSING_TIME_MS: Record<Service, number> = {
  client: 0,
  cdn: 12,
  gateway: 18,
  api1: 25,
  api2: 25,
  redis: 15,
  db: 95,
  queue: 20,
  worker: 160,
}

export class ServiceNode {
  online = true
  waiting: Packet[] = []
  current?: Packet
  readonly duration: number

  constructor(readonly id: Service) {
    this.duration = PROCESSING_TIME_MS[id]
  }
}
