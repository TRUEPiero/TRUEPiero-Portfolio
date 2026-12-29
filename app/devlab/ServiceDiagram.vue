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
const nodeMarginPx = 8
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
  client: [60, 32],
  cdn: [212, 32],
  gateway: [136, 108],
  api1: [60, 184],
  api2: [212, 184],
  redis: [54, 318],
  db: [218, 318],
  queue: [136, 380],
  worker: [136, 458],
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

const diagram = ref<HTMLElement>()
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

function selectService(id: Service, event: Event) {
  selected.value = id
  const node = event.currentTarget
  if (!isCompact.value || !(node instanceof SVGGElement)) {
    return
  }

  // После прокрутки к фокусу край SVG-узла может остаться за границей окна.
  requestAnimationFrame(() => {
    const content = node.closest('.content')
    if (!content || selected.value !== id) {
      return
    }
    const box = node.getBoundingClientRect()
    const view = content.getBoundingClientRect()
    const above = box.top - view.top - nodeMarginPx
    const below = box.bottom - view.bottom + nodeMarginPx
    if (above < 0 || below > 0) {
      content.scrollBy({ top: above < 0 ? above : below, behavior: 'instant' })
    }
  })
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
  if (!diagram.value) {
    return
  }
  observer = new ResizeObserver(([entry]) => {
    if (entry) {
      isCompact.value = entry.contentRect.width < compactThresholdPx
    }
  })
  observer.observe(diagram.value)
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
  <div ref="diagram" class="diagram-scroll" role="group" aria-label="Сервисы DevLab">
    <svg
      :class="{ compact: isCompact }"
      class="diagram"
      :viewBox="isCompact ? '0 0 272 490' : '0 0 845 252'"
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
        @click="selectService(id, $event)"
        @keydown.enter.prevent="selectService(id, $event)"
        @keydown.space.prevent="selectService(id, $event)"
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
          :font-size="isCompact ? 12 : 11"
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
@container (max-width:570px) {
  .guide {
    margin-top: 6px;
    padding: 6px 8px;
    line-height: 1.35;
  }
  .legend,
  .explanation {
    gap: 4px 10px;
  }
  .legend {
    margin-bottom: 4px;
  }
}
@container mobile-lab (width >= 600px) and (height <= 320px) {
  .diagram-scroll {
    grid-column: 2;
    grid-row: 2 / -1;
    width: 100%;
  }
  .guide {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin-top: 4px;
    padding: 4px 8px;
    line-height: 1.3;
  }
  .explanation {
    gap: 3px 8px;
  }
  .legend {
    order: 1;
    margin: 0;
  }
}
.diagram {
  margin: 4px auto;
  max-height: 252px;
}
.diagram.compact {
  max-width: 340px;
  max-height: none;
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
