<script setup lang="ts">
import type { Component } from 'vue'
import type { ProjectName } from '~/data/showcase'

defineProps<{ name: ProjectName }>()

function lazyDemo(loader: () => Promise<{ default: Component }>) {
  return defineAsyncComponent({
    loader,
    loadingComponent: () => h('span', { role: 'status' }, 'Загружаем пример…'),
    errorComponent: () => h('span', { role: 'alert' }, 'Не удалось загрузить пример.'),
  })
}

const demos: Partial<Record<ProjectName, Component>> = {
  'Restaurant Booking': lazyDemo(() => import('./RestaurantDemo.vue')),
  'JSON Everywhere': lazyDemo(() => import('./JsonDemo.vue')),
  Mockly: lazyDemo(() => import('./MocklyDemo.vue')),
  Holder: lazyDemo(() => import('./HolderDemo.vue')),
}

const expanded = ref(false)
const panelId = useId()
const root = ref<HTMLElement>()

function toggle() {
  expanded.value = !expanded.value
  if (expanded.value) {
    root.value?.scrollIntoView({ block: 'start', inline: 'nearest' })
  }
}
</script>

<template>
  <div v-if="demos[name]" ref="root" class="project-demo">
    <div class="intro">
      <div>
        <h4>Локальный пример</h4>
        <span>Вымышленные данные без сохранения</span>
      </div>
      <button type="button" :aria-expanded="expanded" :aria-controls="panelId" @click="toggle">
        {{ expanded ? 'Скрыть пример' : 'Попробовать' }}
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m3 6 5 5 5-5" />
        </svg>
      </button>
    </div>
    <div :id="panelId" :hidden="!expanded" class="panel">
      <component :is="demos[name]" v-if="expanded" />
    </div>
  </div>
</template>

<style scoped>
.project-demo {
  grid-column: 1 / -1;
  min-width: 0;
  container-type: inline-size;
  border-top: 1px solid var(--line);
  padding-top: 20px;
}

.intro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

h4 {
  margin: 0;
  font-size: 17px;
  letter-spacing: -0.02em;
}

.intro span {
  color: var(--sub);
  font-size: 14px;
}

.intro button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 42px;
  background: var(--mint);
  color: var(--primary-text);
  font-size: 14px;
  font-weight: 600;
}

.intro button[aria-expanded='true'] {
  background: var(--bg);
  color: var(--text);
  box-shadow: inset 0 0 0 1px var(--line);
}

svg {
  width: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
}

[aria-expanded='true'] svg {
  transform: rotate(180deg);
}

.panel {
  margin-top: 16px;
}

@container (max-width: 440px) {
  .intro button {
    width: 100%;
  }
}

@media print {
  .project-demo {
    display: none;
  }
}
</style>
