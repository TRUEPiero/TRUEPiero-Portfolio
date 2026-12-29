<script setup lang="ts">
import { endpoints } from '~/data/endpoints'

import type { Endpoint } from '~/data/endpoints'

const selected = ref<Endpoint>('about')
const fileContents = computed(() => JSON.stringify(endpoints[selected.value], null, 2))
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
    <pre class="card">{{ fileContents }}</pre>
  </div>
</template>
