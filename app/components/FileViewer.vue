<script setup lang="ts">
import { endpoints, type Endpoint } from '~/data/endpoints'
const selected = ref<Endpoint>('about')
</script>
<template>
  <div>
    <h2>~/portfolio</h2>
    <p>Данные портфолио · только чтение</p>
    <div class="row">
      <button
        v-for="(_, key) in endpoints"
        :key="key"
        :data-file="key"
        :class="{ primary: key === selected }"
        @click="selected = key"
      >
        {{ key }}.json
      </button>
    </div>
    <pre class="card">{{ JSON.stringify(endpoints[selected], null, 2) }}</pre>
  </div>
</template>
