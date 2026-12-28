<script setup lang="ts">
import { endpoints, type Endpoint } from '~/data/endpoints'
import {
  calculateMetrics,
  createSimulation,
  sendRequest,
  services,
  setService,
  type Service,
} from '~/utils/simulator'
const { simulation, open, message } = useDesktop()
const path = ref<Endpoint>('projects')
const selected = ref<Service>('redis')
const isOffline = computed(() => simulation.value.offline.includes(selected.value))
const metrics = computed(() => calculateMetrics(simulation.value))
const sliders = [
  { key: 'rate', label: 'rps', max: 500 },
  { key: 'delay', label: 'мс сети', max: 500 },
  { key: 'ttl', label: 'с TTL', max: 60 },
] as const
function toggle() {
  message.value = setService(simulation.value, selected.value, isOffline.value)
}
watch(
  () => simulation.value.ttl,
  () => (simulation.value.expiresAt = {}),
)
</script>
<template>
  <div>
    <div class="row">
      <b>Fullstack Simulator</b><span class="space" />
      <select v-model="path" aria-label="Маршрут">
        <option v-for="(_, key) in endpoints" :key="key" :value="key">GET /api/{{ key }}</option>
      </select>
      <button id="send" class="primary" @click="sendRequest(simulation, path)">Отправить →</button>
      <button @click="open('monitor')">Монитор</button>
    </div>
    <ServiceDiagram v-model="selected" />
    <div class="row">
      <strong>{{ services[selected] }} · {{ isOffline ? 'OFF' : 'ON' }}</strong>
      <button :disabled="selected === 'client'" @click="toggle">
        {{ isOffline ? 'Запустить' : 'Остановить' }}
      </button>
      <button @click="simulation.expiresAt = {}">Очистить кеш</button>
      <button @click="simulation.paused = !simulation.paused">
        {{ simulation.paused ? 'Продолжить' : 'Пауза' }}
      </button>
      <button @click="simulation = createSimulation()">Сброс</button>
    </div>
    <p class="row">
      <label v-for="slider in sliders" :key="slider.key">
        <input v-model.number="simulation[slider.key]" type="range" min="0" :max="slider.max" />
        {{ simulation[slider.key] }} {{ slider.label }}</label
      >
    </p>
    <small
      >{{ metrics.rate }} rps · БД {{ metrics.databaseRate }}/с · ошибок {{ metrics.errors }}/с ·
      очередь {{ Math.floor(simulation.queue) }}</small
    >
    <pre id="trace" class="card">{{ simulation.trace }}</pre>
    <p>
      Выбери узел для управления. Пауза останавливает фоновый поток и таймер кеша. Ручные GET
      выполняются отдельно.
    </p>
  </div>
</template>
