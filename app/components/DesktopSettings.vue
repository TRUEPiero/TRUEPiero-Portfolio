<script setup lang="ts">
import { apps } from '~/data/apps'
const { light, blue } = useDesktop()
function reset() {
  for (const id of Object.keys(apps)) localStorage.removeItem('win' + id)
  location.reload()
}
</script>
<template>
  <div>
    <p>
      <label><input v-model="light" type="checkbox" /> Светлые окна</label>
    </p>
    <p>
      <label><input v-model="blue" type="checkbox" /> Альтернативные обои</label>
    </p>
    <button @click="reset">Сбросить расположение окон</button>
  </div>
</template>
