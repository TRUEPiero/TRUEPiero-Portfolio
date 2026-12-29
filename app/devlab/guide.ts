import { services } from './nodes'

import type { Service } from './nodes'
import type { Packet, Simulation } from './simulation'

// Фоновый запрос остаётся выбранным и во время обработки внутри узла.
export function visiblePacket(
  engine: Simulation,
  selectedId: number | undefined,
  showTraffic: boolean,
): Packet | undefined {
  const manual = engine.requests.find((packet) => packet.id === selectedId)
  if (manual && !manual.response) {
    return manual
  }
  if (showTraffic && engine.rate && engine.sampleId !== undefined) {
    return engine.active.get(engine.sampleId) ?? manual
  }
  return manual
}

export function packetColor(packet: Packet): string {
  if (packet.failure) {
    return '#f47373'
  }
  return isReply(packet) ? 'var(--mint)' : 'var(--accent)'
}

function isReply(packet: Packet) {
  const isStorageReply = ['redis', 'db'].includes(packet.node) && packet.hop !== undefined
  return packet.phase === 'return' || isStorageReply
}

export function describe(packet: Packet, engine: Simulation): string {
  if (packet.finished !== undefined) {
    const elapsedMs = Math.round(packet.finished - packet.started)
    const result = packet.failure ? 'ошибку 503' : 'ответ 200 OK'
    return `Браузер получил ${result} за ${elapsedMs} мс`
  }
  const { node, hop } = packet
  if (!hop) {
    return describeProcessing(packet, engine)
  }
  const direction = services[node] + ' → ' + services[hop.to]
  if (packet.failure) {
    return direction + ' · возврат ошибки 503'
  }
  return direction + ' · ' + purpose(packet, hop.to)
}

function describeProcessing(packet: Packet, engine: Simulation) {
  const { node, phase } = packet
  if (engine.node(node).current !== packet) {
    return 'Запрос ждёт в очереди · ' + services[node]
  }
  if (phase === 'return') {
    return services[node] + ' обрабатывает ответ'
  }
  switch (node) {
    case 'gateway':
      return 'Nginx выбирает доступный сервер API'
    case 'db':
      return 'PostgreSQL читает данные'
    case 'redis':
      return phase === 'write' ? 'Redis сохраняет данные' : 'Redis ищет данные в кеше'
    default:
      return services[node] + ' обрабатывает запрос'
  }
}

function purpose(packet: Packet, to: Service) {
  if (packet.phase === 'return') {
    return 'передача ответа браузеру'
  }
  if (to === 'redis') {
    return packet.phase === 'write' ? 'сохранение результата в кеше' : 'проверка кеша'
  }
  if (to === 'db') {
    return 'чтение данных из базы'
  }
  if (packet.node === 'db') {
    return 'база вернула данные'
  }
  if (packet.node === 'redis') {
    if (packet.cache === 'BYPASS') {
      return 'кеш недоступен'
    }
    if (packet.phase === 'write') {
      return 'запись подтверждена'
    }
    return packet.cache === 'HIT' ? 'данные найдены в кеше' : 'в кеше нет данных'
  }
  if (to === 'cdn') {
    return 'отправка запроса'
  }
  if (to === 'gateway') {
    return 'передача балансировщику'
  }
  return 'передача выбранному серверу'
}
