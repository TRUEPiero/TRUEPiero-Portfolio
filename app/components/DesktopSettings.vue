<script setup lang="ts">
import { apps } from '~/data/apps'

const { light, blue, message } = useDesktop()

function resetWindowPositions() {
  try {
    for (const id of Object.keys(apps)) {
      localStorage.removeItem('win' + id)
    }
  } catch {
    message.value = 'Не удалось сбросить расположение окон. Проверьте доступ к хранилищу браузера.'
    return
  }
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
    <button @click="resetWindowPositions">Сбросить расположение окон</button>
  </div>
</template>
