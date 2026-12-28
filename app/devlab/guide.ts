import { services, type Service } from './nodes'
import type { Packet, Simulation } from './simulation'

// Фоновый запрос остаётся выбранным и во время обработки внутри узла.
export function visiblePacket(
  engine: Simulation,
  selectedId: number | undefined,
  showTraffic: boolean,
) {
  const manual = engine.requests.find((packet) => packet.id === selectedId)
  if (manual && !manual.response) return manual
  if (showTraffic && engine.rate && engine.sampleId !== undefined) {
    return engine.active.get(engine.sampleId) ?? manual
  }
  return manual
}

export function packetColor(packet: Packet) {
  if (packet.failure) return '#f47373'
  return isReply(packet) ? 'var(--mint)' : 'var(--accent)'
}

function isReply(packet: Packet) {
  return packet.phase === 'return' || (['redis', 'db'].includes(packet.node) && !!packet.hop)
}

export function describe(packet: Packet, engine: Simulation) {
  if (packet.finished !== undefined) {
    const elapsed = Math.round(packet.finished - packet.started)
    return (
      (packet.failure ? 'Браузер получил ошибку 503' : 'Браузер получил ответ 200 OK') +
      ' за ' +
      elapsed +
      ' мс'
    )
  }
  const { node, hop, phase } = packet
  if (!hop) {
    if (engine.node(node).current !== packet) return 'Запрос ждёт в очереди · ' + services[node]
    if (phase === 'return') return services[node] + ' обрабатывает ответ'
    if (node === 'gateway') return 'Nginx выбирает доступный сервер API'
    if (node === 'db') return 'PostgreSQL читает данные'
    if (node === 'redis')
      return phase === 'write' ? 'Redis сохраняет данные' : 'Redis ищет данные в кеше'
    return services[node] + ' обрабатывает запрос'
  }
  const direction = services[node] + ' → ' + services[hop.to]
  if (packet.failure) return direction + ' · возврат ошибки 503'
  return direction + ' · ' + purpose(packet, hop.to)
}

function purpose(packet: Packet, to: Service) {
  if (packet.phase === 'return') return 'передача ответа браузеру'
  if (to === 'redis')
    return packet.phase === 'write' ? 'сохранение результата в кеше' : 'проверка кеша'
  if (to === 'db') return 'чтение данных из базы'
  if (packet.node === 'db') return 'база вернула данные'
  if (packet.node === 'redis') {
    if (packet.cache === 'BYPASS') return 'кеш недоступен'
    if (packet.phase === 'write') return 'запись подтверждена'
    return packet.cache === 'HIT' ? 'данные найдены в кеше' : 'в кеше нет данных'
  }
  if (to === 'cdn') return 'отправка запроса'
  if (to === 'gateway') return 'передача балансировщику'
  return 'передача выбранному серверу'
}
