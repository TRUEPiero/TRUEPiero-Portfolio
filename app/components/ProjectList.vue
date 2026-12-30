<script setup lang="ts">
import ProjectCover from '~/components/ProjectCover.vue'
import ProjectDetails from '~/components/ProjectDetails.vue'
import ProjectGallery from '~/components/ProjectGallery.vue'
import RepositoryDate from '~/components/RepositoryDate.vue'
import RepositorySummary from '~/components/RepositorySummary.vue'
import TechnologyIcon from '~/components/TechnologyIcon.vue'
import snapshot from '~/data/github-stats.json'
import { projectMedia, type Screenshot } from '~/data/project-media'
import { profile } from '~/data/profile'
import { repositoriesFor, type RepositoryStats } from '~/data/repositories'
import { showcase, type ProjectName } from '~/data/showcase'

const { open } = useDesktop()
const { baseURL } = useRuntimeConfig().app
const statsByUrl: Partial<Record<string, RepositoryStats>> = snapshot

function localShot(shot: Screenshot) {
  return { ...shot, src: baseURL.replace(/\/$/, '') + shot.src }
}

const projects = profile.projects.map((project) => {
  const { accent, shots } = projectMedia[project.name]
  const details = showcase[project.name]
  const repositories = repositoriesFor(project).map((repo) => ({
    ...repo,
    stats: statsByUrl[repo.url],
  }))
  const lastCommit = repositories
    .map(({ stats }) => stats?.lastCommit)
    .filter((date): date is string => Boolean(date))
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0]
  return {
    ...project,
    repositories,
    lastCommit,
    details,
    accent,
    shots: [localShot(shots[0]), localShot(shots[1])] as const,
    searchText: [project.name, project.stack, ...details.extraStack].join(' ').toLowerCase(),
  }
})
const projectCategories = projects.map(({ details }) => details.category)
const categories = ['Все', ...new Set(projectCategories)]

const query = ref('')
const category = ref('Все')
const selectedName = ref<ProjectName>()
const searchInput = ref<HTMLInputElement>()
const backButton = ref<HTMLButtonElement>()
let returnTarget: HTMLButtonElement | undefined
let catalogScroll = 0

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

async function showDetails(name: ProjectName, event: MouseEvent) {
  if (!(event.currentTarget instanceof HTMLButtonElement)) {
    return
  }
  returnTarget = event.currentTarget
  const viewport = returnTarget.closest('.content, #classic')
  catalogScroll = viewport?.scrollTop ?? 0
  selectedName.value = name
  await nextTick()

  const back = backButton.value
  back?.focus({ preventScroll: true })
  if (viewport && back) {
    const inset = 12
    viewport.scrollTop +=
      back.getBoundingClientRect().top - viewport.getBoundingClientRect().top - inset
  }
}

async function showCatalog() {
  selectedName.value = undefined
  await nextTick()

  const viewport = returnTarget?.closest('.content, #classic')
  if (viewport) {
    viewport.scrollTop = catalogScroll
  }
  returnTarget?.focus({ preventScroll: true })
  returnTarget = undefined
}
</script>

<template>
  <div class="catalog">
    <div v-show="!selectedName" class="heading">
      <h2>Проекты</h2>
      <input
        ref="searchInput"
        v-model="query"
        type="search"
        aria-label="Поиск проектов"
        placeholder="Название или стек"
      />
    </div>
    <div v-show="!selectedName" class="filters">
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
    <div class="cards" :class="{ single: selectedName }">
      <div
        v-for="project in projects"
        v-show="selectedName ? selectedName === project.name : matches.includes(project)"
        :key="project.name"
        class="card"
        :class="{ expanded: selectedName === project.name }"
        :style="{ '--project-color': project.accent }"
      >
        <ProjectCover
          v-show="!selectedName"
          :name="project.name"
          :src="project.shots[0].src"
          @click="showDetails(project.name, $event)"
        />
        <ProjectGallery
          v-if="selectedName === project.name"
          :name="project.name"
          :shots="project.shots"
        />
        <div class="summary">
          <div class="identity">
            <span class="symbol" aria-hidden="true">{{ project.details.symbol }}</span>
            <div>
              <h3>{{ project.name }}</h3>
              <small>
                {{ project.details.category }}
                <span v-if="project.lastCommit" class="commit" title="Последний коммит">
                  · Коммит <RepositoryDate :value="project.lastCommit" />
                </span>
              </small>
            </div>
          </div>
          <p>{{ project.description }}</p>
          <div class="stack" role="group" aria-label="Технологии">
            <span v-for="technology in project.stack.split(' · ')" :key="technology">
              <TechnologyIcon :name="technology" />
              {{ technology }}
            </span>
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
            <button v-if="'app' in project" @click="open(project.app)">Открыть терминал →</button>
            <a
              v-for="repository in project.repositories"
              :key="repository.url"
              :href="repository.url"
              target="_blank"
              rel="noopener"
            >
              {{ repository.label }} ↗
            </a>
          </div>
        </div>
        <template v-if="selectedName === project.name">
          <ProjectDetails :details="project.details" />
          <RepositorySummary :repositories="project.repositories" />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.catalog {
  container-type: inline-size;
}

.heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.heading h2 {
  margin: 0;
  font: 700 24px/1.2 var(--mono);
}

.heading input {
  flex: 1 1 180px;
  max-width: 390px;
  min-width: 0;
  padding: 8px 12px;
  font-size: 16px;
  border: 1px solid var(--frame);
}

.heading input::placeholder {
  color: var(--sub);
  opacity: 1;
}

.filters {
  display: grid;
  gap: 12px;
}

.filters button {
  min-height: 40px;
  padding-inline: 12px;
  font-weight: 600;
}

.filters [aria-pressed='false'] {
  box-shadow: inset 0 0 0 1px var(--line);
}

.filters [aria-pressed='false']:is(:hover, :focus-visible) {
  box-shadow: inset 0 0 0 1px var(--mint);
}

.back::before {
  content: '←';
  color: var(--mint);
  margin-right: 8px;
}

.filters,
.back {
  margin-bottom: 16px;
}

.row {
  gap: 8px;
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
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 16px;
}

.card {
  --project-ink: color-mix(in srgb, var(--project-color) 30%, var(--text));
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 0;
  border-radius: 11px;
}

.card:not(.expanded):is(:hover, :focus-within) {
  --preview-scale: 1.055;
  border-color: color-mix(in srgb, var(--project-color) 52%, var(--frame));
  box-shadow: 0 6px 20px #0002;
}

@media (prefers-reduced-motion: no-preference) {
  .card {
    transition:
      border-color 200ms ease,
      box-shadow 200ms ease;
  }
}

.summary {
  container-type: inline-size;
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 16px;
  min-width: 0;
}

.identity {
  display: flex;
  align-items: center;
  gap: 12px;
}

.symbol {
  display: grid;
  place-items: center;
  flex: 0 0 40px;
  height: 40px;
  background: color-mix(in srgb, var(--project-color) 13%, var(--bg));
  color: color-mix(in srgb, var(--project-color) 48%, var(--text));
  border: 1px solid color-mix(in srgb, var(--project-color) 38%, transparent);
  border-radius: 8px;
  font: bold 20px/1 var(--mono);
}

h3 {
  margin: 0;
  font-size: 19px;
  line-height: 1.2;
}

.identity small {
  display: block;
  margin-top: 2px;
  font: 13px/18px system-ui;
  color: var(--project-ink);
}

.commit {
  color: var(--sub);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.summary p {
  margin: 12px 0;
  font-size: 14px;
  line-height: 1.48;
}

.stack {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: auto;
  margin-bottom: 12px;
}

.stack span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 6px;
  border: 1px solid color-mix(in srgb, var(--project-color) 18%, transparent);
  border-radius: 5px;
  background: var(--bg);
  font: 12px/1.3 var(--mono);
}

.actions {
  gap: 4px 8px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.actions > * {
  background: transparent;
  padding: 9px 0;
  font-weight: 500;
}

.actions .details {
  margin-right: auto;
  padding-inline: 10px;
  background: color-mix(in srgb, var(--project-color) 12%, var(--card));
  color: var(--project-ink);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--project-color) 50%, var(--frame));
  font-weight: 700;
}

.actions .details:is(:hover, :focus-visible) {
  background: var(--mint);
  color: var(--primary-text);
  box-shadow: none;
  filter: none;
}

.actions > :not(.details):is(:hover, :focus-visible) {
  color: var(--mint);
  box-shadow: none;
  filter: none;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.cards.single {
  grid-template-columns: minmax(0, 1fr);
}

.expanded {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 22px;
  padding: clamp(12px, 2.4cqw, 26px);
}

.expanded .summary {
  padding: 0;
}

.expanded h3 {
  font-size: clamp(22px, 3cqw, 32px);
}

.expanded p {
  font-size: 15px;
}

@container (min-width: 700px) {
  .expanded {
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  }
}

@container (max-width: 320px) {
  .summary {
    padding: 12px;
  }

  .actions:has(button + button) .details {
    flex-basis: 100%;
  }
}

@container (max-width: 275px) {
  .actions:has(a + a) .details {
    flex-basis: 100%;
  }
}

@media print {
  .heading {
    display: block !important;
  }

  .filters,
  .symbol,
  .heading input {
    display: none;
  }

  .card {
    display: flex !important;
  }

  .stack span,
  .identity small {
    color: #333;
    background: transparent;
    border-color: #ccc;
  }
}
</style>
