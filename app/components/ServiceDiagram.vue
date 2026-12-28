<script setup lang="ts">
import { services, type Service } from '~/utils/simulator'

type Layout = Record<Service, [number, number]>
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
const selected = defineModel<Service>({ required: true })
const { simulation } = useDesktop()
const svg = ref<SVGSVGElement>()
const packet = ref<SVGCircleElement>()
const compact = ref(false)
const coords = computed(() => (compact.value ? narrow : wide))
const cacheSize = computed(() => Object.keys(simulation.value.expiresAt).length)
function border(id: Service) {
  if (simulation.value.offline.includes(id)) return '#ed646a'
  return selected.value === id ? 'var(--accent)' : 'var(--line)'
}
let observer: ResizeObserver
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) compact.value = entry.contentRect.width < 575
  })
  observer.observe(svg.value!)
})
onUnmounted(() => observer.disconnect())

watch(
  () => simulation.value.requestNumber,
  () => {
    const { route, delay } = simulation.value
    if (!route.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const roundTrip = [...route, ...route.slice(0, -1).reverse()]
    const frames = roundTrip.map((id) => {
      const [x, y] = coords.value[id]
      return { transform: 'translate(' + x + 'px,' + y + 'px)', opacity: 1 }
    })
    packet.value?.animate(frames, roundTrip.length * 130 + delay)
  },
)
</script>
<template>
  <svg ref="svg" class="diagram" :viewBox="compact ? '0 0 410 304' : '0 0 845 252'">
    <path
      v-for="[from, to] in edges"
      :key="from + to"
      :d="'M' + coords[from] + 'L' + coords[to]"
      stroke="var(--sub)"
      opacity=".45"
      stroke-dasharray="5 4"
    />
    <g
      v-for="(label, id) in services"
      :key="id"
      role="button"
      tabindex="0"
      :transform="'translate(' + coords[id] + ')'"
      @click="selected = id"
      @keydown.enter="selected = id"
    >
      <rect
        x="-59"
        y="-29"
        width="118"
        height="58"
        rx="10"
        stroke-width="2"
        fill="var(--card)"
        :stroke="border(id)"
      />
      <text text-anchor="middle" fill="var(--text)" y="-2">{{ label }}</text>
      <text text-anchor="middle" fill="var(--mint)" font-size="12" y="17">
        {{ simulation.offline.includes(id) ? 'OFF' : id === 'redis' ? cacheSize + ' keys' : 'ON' }}
      </text>
    </g>
    <circle
      ref="packet"
      opacity="0"
      pointer-events="none"
      r="7"
      :fill="simulation.trace.includes('503 ·') ? '#ff7373' : 'var(--mint)'"
    />
  </svg>
</template>
