<script setup lang="ts">
import { profile } from '~/data/profile'
import { showcase } from '~/data/showcase'

const { open } = useDesktop()
const { baseURL } = useRuntimeConfig().app
const projects = profile.projects.map((project) => ({
  ...project,
  details: showcase[project.name],
  searchText: `${project.name} ${project.stack}`.toLowerCase(),
}))
const projectCategories = projects.map(({ details }) => details.category)
const categories = ['Все', ...new Set(projectCategories)]

const query = ref('')
const category = ref('Все')
const selectedName = ref('')
const searchInput = ref<HTMLInputElement>()
const backButton = ref<HTMLButtonElement>()
let returnTarget: HTMLButtonElement | undefined

const matches = computed(() => {
  const term = query.value.trim().toLowerCase()
  return projects.filter((project) => {
    const inCategory = category.value === 'Все' || category.value === project.details.category
    return inCategory && project.searchText.includes(term)
  })
})

function resetFilters() {
  query.value = ''
  category.value = 'Все'
  searchInput.value?.focus()
}

async function showDetails(name: string, event: MouseEvent) {
  if (!(event.currentTarget instanceof HTMLButtonElement)) {
    return
  }
  returnTarget = event.currentTarget
  selectedName.value = name
  await nextTick()
  backButton.value?.focus()
  backButton.value?.scrollIntoView({ block: 'nearest' })
}

async function showCatalog() {
  selectedName.value = ''
  await nextTick()
  returnTarget?.focus()
  returnTarget = undefined
}

function screenshotUrl(path: string) {
  return baseURL.replace(/\/$/, '') + path
}
</script>

<template>
  <div class="catalog">
    <h2>Проекты</h2>
    <div v-show="!selectedName" class="filters">
      <input
        ref="searchInput"
        v-model="query"
        type="search"
        aria-label="Поиск проектов"
        placeholder="Название или стек"
      />
      <div class="row" role="group" aria-label="Категории проектов">
        <button
          v-for="item in categories"
          :key="item"
          :aria-pressed="category === item"
          @click="category = item"
        >
          {{ item }}
        </button>
      </div>
      <div v-if="!matches.length" class="row">
        <span role="status">Проекты не найдены</span>
        <button class="primary" @click="resetFilters">Сбросить</button>
      </div>
    </div>
    <button v-show="selectedName" ref="backButton" class="back" @click="showCatalog">
      К проектам
    </button>
    <div class="cards">
      <div
        v-for="project in projects"
        v-show="selectedName ? selectedName === project.name : matches.includes(project)"
        :key="project.name"
        class="card"
      >
        <div class="identity">
          <span class="symbol" aria-hidden="true">{{ project.details.symbol }}</span>
          <div>
            <small>{{ project.details.category }}</small>
            <h3>{{ project.name }}</h3>
          </div>
        </div>
        <small>{{ project.stack }}</small>
        <p>{{ project.description }}</p>
        <div v-if="selectedName === project.name" class="architecture">
          <h4>Как это работает</h4>
          <ol>
            <li v-for="(step, index) in project.details.steps" :key="index">{{ step }}</li>
          </ol>
          <p>{{ project.details.decision }}</p>
          <img
            v-if="project.details.image"
            :src="screenshotUrl(project.details.image)"
            :alt="'Интерфейс ' + project.name"
          />
        </div>
        <div class="row actions">
          <button
            v-show="!selectedName"
            class="details"
            :aria-label="'Подробнее о ' + project.name"
            @click="showDetails(project.name, $event)"
          >
            Подробнее →
          </button>
          <button v-if="'app' in project" @click="open(project.app)">Открыть →</button>
          <template v-else-if="'repositories' in project">
            <a
              v-for="repository in project.repositories"
              :key="repository.url"
              :href="repository.url"
              target="_blank"
              rel="noopener"
            >
              {{ repository.label }} ↗
            </a>
          </template>
          <a v-else :href="project.url" target="_blank" rel="noopener">Исходный код ↗</a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.catalog {
  container-type: inline-size;
}

.filters {
  display: grid;
  gap: 10px;
}

.filters input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--line);
}

.filters,
.back {
  margin-bottom: 16px;
}

.row {
  gap: 6px;
}

.row > * {
  font-size: 13px;
  padding: 9px 11px;
}

.filters [aria-pressed='true'] {
  background: var(--mint);
  color: var(--primary-text);
}

.cards {
  grid-template-columns: repeat(auto-fit, minmax(min(290px, 100%), 1fr));
}

.card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: 8px;
}

.identity {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 14px;
}

.symbol {
  display: grid;
  place-items: center;
  flex: 0 0 58px;
  min-height: 58px;
  font: bold 29px var(--mono);
  color: var(--mint);
  border: 1px solid color-mix(in srgb, var(--mint) 36%, transparent);
  border-radius: 8px;
  background:
    radial-gradient(circle, var(--line) 0.8px, transparent 1px) 0 0 / 8px 8px,
    var(--bg);
}

h3,
h4 {
  margin: 0;
}

.identity small {
  color: var(--sub);
}

.actions {
  margin-top: auto;
}

.details {
  color: var(--mint);
  border: 1px solid currentColor;
}

ol {
  display: flex;
  gap: 26px;
  padding: 0;
  list-style: none;
}

li {
  position: relative;
  flex: 1;
  padding: 12px;
  text-align: center;
  background: var(--bg);
  color: var(--mint);
  font: 14px/1.5 var(--mono);
  border: 1px solid var(--line);
  border-radius: 5px;
}

li + li::before {
  content: '→';
  position: absolute;
  left: -14px;
  top: 50%;
  transform: translate(-50%, -50%);
}

.architecture img {
  display: block;
  width: 100%;
  margin-bottom: 16px;
  border: 1px solid var(--line);
  border-radius: 6px;
}

@container (max-width: 560px) {
  ol {
    flex-direction: column;
  }

  li + li::before {
    content: '↓';
    left: 50%;
    top: -14px;
  }
}

@media print {
  .filters,
  .architecture,
  .symbol {
    display: none;
  }

  .card {
    display: flex !important;
  }
}
</style>
