<script setup lang="ts">
import { computed, ref } from 'vue'

import { endpoints } from '~/data/endpoints'

import { services } from './nodes'
import ServiceDiagram from './ServiceDiagram.vue'

import type { Endpoint } from '~/data/endpoints'
import type { Service } from './nodes'
import type { LabSession } from './session'
import type { Packet } from './simulation'

const props = defineProps<{ lab: LabSession }>()
defineEmits<{ monitor: [] }>()

const { state, paused, speed, selectedId, canRewind, canSend, learning, showTraffic } = props.lab
const selected = ref<Service>('redis')
const path = ref<Endpoint>('projects')
const speedFactors = [0.1, 0.25, 0.5, 1, 2, 5, 10]
const sliders = [
  { key: 'rate', label: 'Нагрузка', unit: 'rps', min: 0, max: 60 },
  { key: 'delay', label: 'Переход', unit: 'мс', min: 20, max: 500 },
  { key: 'ttl', label: 'TTL', unit: 'с', min: 0, max: 60 },
] as const

const current = computed(() => state.value.node(selected.value))
const metrics = computed(() => state.value.metrics)
const elapsedSeconds = computed(() => (state.value.now / 1000).toFixed(2))

function changeMode(isLearning: boolean) {
  if (learning.value === isLearning) {
    return
  }

  learning.value = isLearning
  speed.value = isLearning ? 0.1 : 1
  state.value.setLoad(0)
  props.lab.refresh()
}

function configure(key: (typeof sliders)[number]['key'], event: Event) {
  const input = event.target
  if (!(input instanceof HTMLInputElement)) {
    return
  }

  const value = Number(input.value)
  if (key === 'rate') {
    state.value.setLoad(value)
  } else {
    state.value[key] = value
  }
  if (key === 'ttl') {
    state.value.cache.clear()
  }
  props.lab.refresh()
}

function clearCache() {
  state.value.cache.clear()
  props.lab.refresh()
}

function requestStatus(request: Packet) {
  if (request.finished === undefined) {
    return 'в пути'
  }
  return request.failure ? '503' : '200'
}

function formatLog(request: Packet) {
  return request.log.slice().reverse().join('\n')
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
      <label v-else>
        <input v-model="showTraffic" type="checkbox" /> Показать один фоновый запрос
      </label>
      <span class="space" />
      <button @click="$emit('monitor')">Монитор ↗</button>
    </div>
    <div class="row commands">
      <select v-model="path" aria-label="Маршрут">
        <option v-for="(_, key) in endpoints" :key="key" :value="key">GET /api/{{ key }}</option>
      </select>
      <button id="send" :disabled="!canSend" class="primary" @click="lab.send(path)">
        Отправить →
      </button>
      <span class="space" />
      <small>{{ elapsedSeconds }} с</small>
      <select v-model="speed" aria-label="Скорость">
        <option v-for="factor in speedFactors" :key="factor" :value="factor">×{{ factor }}</option>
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
      <small>
        {{ current.online ? 'ON' : 'OFF' }} · {{ current.duration }} мс · очередь
        {{ current.waiting.length }}
      </small>
      <button :disabled="selected === 'client'" @click="lab.service(selected, !current.online)">
        {{ current.online ? 'Остановить' : 'Запустить' }}
      </button>
      <button v-if="selected === 'redis'" @click="clearCache">Очистить кеш</button>
      <span class="space" />
    </div>
    <div class="sliders">
      <label
        v-for="slider in sliders"
        v-show="!learning || slider.key !== 'rate'"
        :key="slider.key"
      >
        {{ slider.label }}
        <input
          type="range"
          :min="slider.min"
          :max="slider.max"
          :value="state[slider.key]"
          @input="configure(slider.key, $event)"
        />
        {{ state[slider.key] }} {{ slider.unit }}
      </label>
    </div>
    <div class="row stats">
      <small>
        Ответы {{ metrics.rate }}/с · БД {{ metrics.databaseRate }}/с · Ошибки
        {{ metrics.errors }}/с
      </small>
      <span class="space" />
      <select v-if="state.requests.length" v-model="selectedId" aria-label="Запрос">
        <option v-for="request in state.requests" :key="request.id" :value="request.id">
          #{{ request.id }} /{{ request.key }} ·
          {{ requestStatus(request) }}
        </option>
      </select>
    </div>
    <template v-for="request in state.requests" :key="request.id">
      <div v-if="request.id === selectedId" class="trace">
        <pre class="card">{{ formatLog(request) }}</pre>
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
@container (max-width:570px) {
  .modes,
  .commands {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    font-size: 12px;
  }
  .modes {
    margin-bottom: 4px;
  }
  .modes span,
  .commands .space {
    display: none;
  }
  .modes label {
    grid-column: 1 / -1;
    grid-row: 2;
  }
  .commands select:first-child {
    grid-column: span 2;
  }
  .commands small {
    text-align: center;
  }
  button,
  select {
    min-width: 0;
    min-height: 36px;
    padding: 4px;
  }
}
@container mobile-lab (width >= 600px) and (height <= 320px) {
  .lab {
    display: grid;
    grid-template-columns: minmax(0, 1fr) min(42%, 340px);
    /* Свободное место под высокой схемой отдаём последней строке с журналом или подсказкой. */
    grid-template-rows: repeat(6, auto) 1fr;
    column-gap: 10px;
    align-items: start;
  }
  .modes {
    grid-column: 1 / -1;
    margin-bottom: 4px;
  }
  .commands {
    display: grid;
    grid-template-columns: 1fr 1.4fr 1fr 0.9fr 0.9fr;
    gap: 4px;
    font-size: 12px;
  }
  .commands .space {
    display: none;
  }
  .commands select:first-child,
  #send {
    grid-column: span 2;
  }
  .commands small {
    text-align: center;
  }
  .modes button,
  .commands button,
  .commands select {
    min-width: 0;
    min-height: 32px;
    padding: 4px;
  }
  .sliders,
  .trace {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
