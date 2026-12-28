<script setup lang="ts">
import { calculateMetrics } from '~/utils/simulator'
const { simulation, open } = useDesktop()
const stats = computed(() => {
  const state = simulation.value
  const metrics = calculateMetrics(state)
  return {
    Поток: metrics.rate + ' rps',
    Задержка: metrics.latency + ' ms',
    'Запросы к БД': metrics.databaseRate + '/с',
    Ошибки: metrics.errors + '/с',
    Очередь: Math.floor(state.queue),
    'Записи в кеше': Object.keys(state.expiresAt).length,
  }
})
const points = computed(() =>
  simulation.value.history.map((rate, index) => [index * 10, 82 - rate * 0.16].join(',')).join(' '),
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
    <p>Запросы в секунду за последнюю минуту. Расчётная модель, без сетевых запросов.</p>
    <button @click="open('lab')">Настроить нагрузку →</button>
  </div>
</template>
