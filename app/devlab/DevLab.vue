<script setup lang="ts">
import { computed, ref } from 'vue'
import { endpoints, type Endpoint } from '../data/endpoints'
import { services, type Service } from './nodes'
import type { LabSession } from './session'
import ServiceDiagram from './ServiceDiagram.vue'

const props = defineProps<{ lab: LabSession }>()
defineEmits<{ monitor: [] }>()
const { state, paused, speed, selectedId, canRewind, learning, showTraffic } = props.lab
const busy = computed(() => state.value.requests.some((request) => !request.response))

function changeMode(learn: boolean) {
  if (learning.value === learn) return
  learning.value = learn
  speed.value = learn ? 0.1 : 1
  state.value.setLoad(0)
  props.lab.refresh()
}
const selected = ref<Service>('redis')
const path = ref<Endpoint>('projects')
const current = computed(() => state.value.node(selected.value))
const metrics = computed(() => state.value.metrics)
const sliders = [
  { key: 'rate', label: 'Нагрузка', unit: 'rps', min: 0, max: 60 },
  { key: 'delay', label: 'Переход', unit: 'мс', min: 20, max: 500 },
  { key: 'ttl', label: 'TTL', unit: 'с', min: 0, max: 60 },
] as const
function configure(key: 'rate' | 'ttl' | 'delay', event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  if (key === 'rate') state.value.setLoad(value)
  else state.value[key] = value
  if (key === 'ttl') state.value.cache.clear()
  props.lab.refresh()
}
function clearCache() {
  state.value.cache.clear()
  props.lab.refresh()
}
</script>
<template>
  <div class="lab">
    <div class="row modes">
      <button :class="{ primary: learning }" :aria-pressed="learning" @click="changeMode(true)">
        Обучение
      </button>
      <button :class="{ primary: !learning }" :aria-pressed="!learning" @click="changeMode(false)">
        Симуляция
      </button>
      <span v-if="learning">Один запрос · шаг за шагом</span>
      <label v-else
        ><input v-model="showTraffic" type="checkbox" /> Показать один фоновый запрос</label
      >
      <span class="space" />
      <button @click="$emit('monitor')">Монитор ↗</button>
    </div>
    <div class="row">
      <select v-model="path" aria-label="Маршрут">
        <option v-for="(_, key) in endpoints" :key="key" :value="key">GET /api/{{ key }}</option>
      </select>
      <button id="send" :disabled="learning && busy" class="primary" @click="lab.send(path)">
        Отправить →
      </button>
      <span class="space" />
      <small>{{ (state.now / 1000).toFixed(2) }} с</small>
      <select v-model="speed" aria-label="Скорость">
        <option v-for="factor in [0.1, 0.25, 0.5, 1, 2, 5, 10]" :key="factor" :value="factor">
          ×{{ factor }}
        </option>
      </select>
      <button @click="paused = !paused">{{ paused ? 'Продолжить' : 'Пауза' }}</button>
      <button :disabled="!canRewind" title="К предыдущему снимку" @click="lab.rewind">
        ↶ Назад
      </button>
      <button @click="lab.step">Шаг →</button>
      <button @click="lab.reset">Сброс</button>
    </div>
    <ServiceDiagram v-model="selected" :lab="lab" />
    <div class="row node">
      <strong>{{ services[selected] }}</strong>
      <small
        >{{ current.online ? 'ON' : 'OFF' }} · {{ current.duration }} мс · очередь
        {{ current.waiting.length }}</small
      >
      <button :disabled="selected === 'client'" @click="lab.service(selected, !current.online)">
        {{ current.online ? 'Остановить' : 'Запустить' }}
      </button>
      <button v-if="selected === 'redis'" @click="clearCache">Очистить кеш</button>
      <span class="space" />
    </div>
    <div class="sliders">
      <label v-for="slider in sliders" v-show="!learning || slider.key !== 'rate'" :key="slider.key"
        >{{ slider.label }}
        <input
          type="range"
          :min="slider.min"
          :max="slider.max"
          :value="state[slider.key]"
          @input="configure(slider.key, $event)"
        />
        {{ state[slider.key] }} {{ slider.unit }}</label
      >
    </div>
    <div class="row stats">
      <small
        >Ответы {{ metrics.rate }}/с · БД {{ metrics.databaseRate }}/с · Ошибки
        {{ metrics.errors }}/с</small
      >
      <span class="space" />
      <select v-if="state.requests.length" v-model="selectedId" aria-label="Запрос">
        <option v-for="request in state.requests" :key="request.id" :value="request.id">
          #{{ request.id }} /{{ request.key }} ·
          {{ request.finished === undefined ? 'в пути' : request.failure ? '503' : '200' }}
        </option>
      </select>
    </div>
    <template v-for="request in state.requests" :key="request.id">
      <div v-if="request.id === selectedId" class="trace">
        <pre class="card">{{ request.log.slice().reverse().join('\n') }}</pre>
        <pre id="trace" class="card">{{ request.response ?? 'Ожидаем ответ…' }}</pre>
      </div>
    </template>
    <p v-if="!state.requests.length">
      Отправь запрос и выбери узел на схеме. Нажми «Шаг», чтобы остановиться на следующем событии.
    </p>
  </div>
</template>
<style scoped>
.modes {
  margin-bottom: 10px;
  color: var(--sub);
}
.modes input {
  vertical-align: middle;
  accent-color: var(--accent);
}
.modes label {
  cursor: pointer;
}
.lab {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
button,
select {
  padding: 7px 10px;
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
.primary:disabled {
  opacity: 0.75;
}
.node,
.stats {
  border-top: 1px solid var(--line);
  padding-top: 10px;
}
.sliders,
.trace {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin: 12px 0;
}
.sliders label {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.sliders input {
  min-width: 40px;
  flex: 1;
}
.trace {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.trace pre {
  height: 150px;
  overflow: auto;
  margin: 0;
  padding: 12px;
  line-height: 1.55;
}
@container (max-width:720px) {
  .sliders,
  .trace {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
