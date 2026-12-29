<script setup lang="ts">
import { useLab } from '~/devlab/session'

const { state: simulation } = useLab()
const { open } = useDesktop()

const sampleSpacing = 10
const chartBaseline = 82
const maxChartRate = 80

const stats = computed(() => {
  const state = simulation.value
  const metrics = state.metrics
  return {
    Поток: metrics.rate + ' rps',
    Задержка: metrics.latency + ' ms',
    'Запросы к БД': metrics.databaseRate + '/с',
    Ошибки: metrics.errors + '/с',
    'Очередь Worker': state.node('worker').waiting.length,
    'Записи в кеше': state.cache.size,
    'Ответов всего': state.completed,
    'Ошибок всего': state.failed,
    'Задач выполнено': state.jobsDone,
    'Задач потеряно': state.jobsDropped,
  }
})

const points = computed(() =>
  simulation.value.history
    .map((rate, index) => {
      const x = index * sampleSpacing
      const y = chartBaseline - Math.min(maxChartRate, rate)
      return `${x},${y}`
    })
    .join(' '),
)
</script>

<template>
  <div>
    <h2>Монитор симуляции</h2>
    <div class="cards">
      <div v-for="(value, label) in stats" :key="label" class="card">
        {{ label }}
        <h2>{{ value }}</h2>
      </div>
    </div>
    <svg viewBox="0 0 600 85" width="100%">
      <polyline fill="none" stroke="var(--mint)" stroke-width="3" :points="points" />
    </svg>
    <p>Ответы клиента за секунду. График показывает последнюю минуту виртуального времени.</p>
    <button @click="open('lab')">Настроить нагрузку →</button>
  </div>
</template>
