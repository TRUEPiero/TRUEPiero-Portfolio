<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import { describe, packetColor, visiblePacket } from './guide'
import { MAX_WAITING_PACKETS, services } from './nodes'

import type { Service } from './nodes'
import type { LabSession } from './session'

type Layout = Record<Service, [number, number]>

const props = defineProps<{ lab: LabSession }>()
const selected = defineModel<Service>({ required: true })

const { state, selectedId, learning, showTraffic, paused } = props.lab
const compactThresholdPx = 575
const queueBarWidth = 86
const wide: Layout = {
  client: [65, 126],
  cdn: [205, 126],
  gateway: [345, 126],
  api1: [485, 68],
  api2: [485, 185],
  redis: [635, 37],
  db: [635, 126],
  queue: [635, 216],
  worker: [776, 216],
}
const narrow: Layout = {
  client: [65, 34],
  cdn: [205, 34],
  gateway: [345, 34],
  api1: [268, 111],
  api2: [130, 111],
  redis: [65, 193],
  db: [205, 193],
  queue: [345, 193],
  worker: [345, 268],
}
const edges: [Service, Service][] = [
  ['client', 'cdn'],
  ['cdn', 'gateway'],
  ['gateway', 'api1'],
  ['gateway', 'api2'],
  ['api1', 'redis'],
  ['api1', 'db'],
  ['api2', 'redis'],
  ['api2', 'db'],
  ['api2', 'queue'],
  ['api1', 'queue'],
  ['queue', 'worker'],
]

const svg = ref<SVGSVGElement>()
const isCompact = ref(false)
const isDetailsOpen = ref(false)
let observer: ResizeObserver | undefined

const coords = computed(() => (isCompact.value ? narrow : wide))
const packet = computed(() =>
  visiblePacket(state.value, selectedId.value, !learning.value && showTraffic.value),
)
const hint = computed(() => {
  if (learning.value) {
    return 'Нажми «Отправить», чтобы проследить путь запроса.'
  }
  return showTraffic.value
    ? 'Отправь запрос или увеличь нагрузку.'
    : 'Фон скрыт. На схеме виден только выбранный запрос.'
})

const arrow = computed(() => {
  // Пакет остаётся тем же объектом, пока узел обрабатывает его между переходами.
  const now = state.value.now
  const hop = packet.value?.hop
  if (!hop) {
    return
  }

  const [x, y] = coords.value[hop.from]
  const [endX, endY] = coords.value[hop.to]
  const progress = (now - hop.start) / (hop.end - hop.start)
  const dx = endX - x
  const dy = endY - y
  // Движение между границами карточек, чтобы маркер не закрывал названия узлов.
  const inset = Math.min(0.45, 51 / Math.abs(dx), 26 / Math.abs(dy))
  const fraction = inset + (1 - 2 * inset) * progress
  return { x: x + dx * fraction, y: y + dy * fraction, angle: (Math.atan2(dy, dx) * 180) / Math.PI }
})

function inspect() {
  paused.value = true
  isDetailsOpen.value = !isDetailsOpen.value
}

function formatRoute(route: Service[]) {
  return route.map((id) => services[id]).join(' → ')
}

function edgePath(from: Service, to: Service) {
  return 'M' + coords.value[from] + 'L' + coords.value[to]
}

function edgeStyle(from: Service, to: Service) {
  const route = packet.value?.route
  const wasVisited = route?.some((id, index) => id === from && route[index + 1] === to)
  return {
    stroke: wasVisited ? 'var(--accent)' : 'var(--sub)',
    'stroke-width': wasVisited ? 3 : 1,
    opacity: wasVisited ? 0.8 : 0.36,
    'stroke-dasharray': wasVisited ? 'none' : '5 4',
  }
}

function borderColor(id: Service) {
  const node = state.value.node(id)
  if (!node.online) {
    return '#ed646a'
  }
  if (packet.value?.node === id) {
    return packetColor(packet.value)
  }
  return selected.value === id ? 'var(--accent)' : 'var(--line)'
}

function serviceStatus(id: Service) {
  const node = state.value.node(id)
  if (!node.online) {
    return 'OFF'
  }
  if (node.waiting.length > 0) {
    return 'В очереди: ' + node.waiting.length
  }
  if (node.current) {
    return 'Обработка'
  }
  if (id === 'redis') {
    return 'В кеше: ' + state.value.cache.size
  }
  return 'Свободен'
}

function queueWidth(id: Service) {
  return (queueBarWidth * state.value.node(id).waiting.length) / MAX_WAITING_PACKETS
}

onMounted(() => {
  if (!svg.value) {
    return
  }
  observer = new ResizeObserver(([entry]) => {
    if (entry) {
      isCompact.value = entry.contentRect.width < compactThresholdPx
    }
  })
  observer.observe(svg.value)
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<template>
  <div class="guide">
    <div class="row legend">
      <span>Запрос</span><span>Ответ</span><span>Ошибка</span>
      <small v-if="!learning">Нагрузка {{ state.rate }}/с · на схеме до 1 запроса</small>
    </div>
    <div v-if="packet" class="row explanation">
      <button @click="inspect">
        {{ packet.manual ? '' : 'Фон ' }}#{{ packet.id }} GET /api/{{ packet.key }}
      </button>
      <strong>{{ describe(packet, state) }}</strong>
    </div>
    <strong v-else>{{ hint }}</strong>
    <div v-if="isDetailsOpen && packet && paused" class="info">
      Маршрут · {{ formatRoute(packet.route) }}
      <pre>{{ packet.data ?? 'Данные ещё не получены' }}</pre>
    </div>
  </div>
  <small class="scroll-hint">Прокрути схему по горизонтали, чтобы увидеть все сервисы.</small>
  <div class="diagram-scroll" role="group" aria-label="Сервисы DevLab">
    <svg
      ref="svg"
      :class="{ compact: isCompact }"
      class="diagram"
      :viewBox="isCompact ? '0 0 410 304' : '0 0 845 252'"
    >
      <path
        v-for="[from, to] in edges"
        :key="from + to"
        :d="edgePath(from, to)"
        v-bind="edgeStyle(from, to)"
      />
      <path
        v-if="packet?.hop"
        :d="edgePath(packet.hop.from, packet.hop.to)"
        :stroke="packetColor(packet)"
        stroke-width="4"
      />
      <g
        v-for="(label, id) in services"
        :key="id"
        role="button"
        :aria-pressed="selected === id"
        tabindex="0"
        :transform="'translate(' + coords[id] + ')'"
        @click="selected = id"
        @keydown.enter.prevent="selected = id"
        @keydown.space.prevent="selected = id"
      >
        <rect
          x="-48"
          y="-24"
          width="96"
          height="48"
          rx="10"
          :stroke-width="selected === id ? 3 : 1.5"
          fill="var(--card)"
          :stroke="borderColor(id)"
        />
        <text text-anchor="middle" fill="var(--text)" y="-3">{{ label }}</text>
        <text
          text-anchor="middle"
          :fill="state.node(id).online ? 'var(--sub)' : '#ed646a'"
          font-size="11"
          y="13"
        >
          {{ serviceStatus(id) }}
        </text>
        <rect
          v-if="state.node(id).waiting.length"
          x="-43"
          y="19"
          height="3"
          rx="1.5"
          :width="queueWidth(id)"
          fill="#ffbf58"
        />
      </g>
      <g
        v-if="packet && arrow"
        class="packet"
        :transform="'translate(' + arrow.x + ' ' + arrow.y + ')'"
        @click="inspect"
      >
        <title>#{{ packet.id }} · Нажми для просмотра</title>
        <g :transform="'rotate(' + arrow.angle + ')'" :fill="packetColor(packet)">
          <path d="M-23 -2 H-4 V2 H-23 Z" opacity=".65" />
          <path d="M11 0 L-8 -9 L-4 0 L-8 9 Z" stroke="var(--bg)" stroke-width="1.5" />
        </g>
        <text
          v-if="packet.manual"
          text-anchor="middle"
          y="-13"
          font-size="11"
          stroke="var(--bg)"
          stroke-width="3"
          paint-order="stroke"
          fill="var(--text)"
        >
          #{{ packet.id }}
        </text>
      </g>
    </svg>
  </div>
</template>
<style scoped>
.guide {
  margin-top: 10px;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--card);
}
.legend {
  font-size: 12px;
  color: var(--sub);
  margin-bottom: 6px;
}
.legend span::before {
  content: '➜';
  color: var(--accent);
  margin-right: 5px;
}
.legend span:nth-child(2)::before {
  color: var(--mint);
}
.legend span:nth-child(3)::before {
  color: #f47373;
}
.explanation button {
  background: var(--bg);
  padding: 4px 8px;
  font: 12px monospace;
}
.scroll-hint {
  display: none;
}
@container (width < 440px) {
  .scroll-hint {
    display: block;
    color: var(--sub);
    margin: 8px 0;
  }
}
.diagram-scroll {
  overflow-x: auto;
  scrollbar-width: thin;
}
.diagram {
  margin: 4px auto;
  min-width: 410px;
  max-height: 252px;
}
.diagram.compact {
  max-height: 350px;
}
.diagram g[role='button']:focus-visible rect:first-child {
  stroke: var(--mint);
  stroke-width: 4;
}
.packet {
  filter: drop-shadow(0 0 4px #a598ff77);
}
@media (prefers-reduced-motion: reduce) {
  .packet {
    display: none;
  }
}
.info pre {
  max-height: 130px;
  overflow: auto;
}
</style>
