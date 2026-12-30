<script setup lang="ts">
const props = defineProps<{ value: string }>()
const date = computed(() => new Date(props.value).toLocaleDateString('ru-RU', { timeZone: 'UTC' }))
</script>

<template>
  <time :datetime="value">{{ date }}</time>
</template>
