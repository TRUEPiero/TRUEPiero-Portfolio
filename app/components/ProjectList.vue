<script setup lang="ts">
import ProjectDemo from '~/components/demos/ProjectDemo.vue'
import ProjectCover from '~/components/ProjectCover.vue'
import ProjectDetails from '~/components/ProjectDetails.vue'
import ProjectGallery from '~/components/ProjectGallery.vue'
import RepositoryDate from '~/components/RepositoryDate.vue'
import RepositorySummary from '~/components/RepositorySummary.vue'
import RollingNumber from '~/components/RollingNumber.vue'
import TechnologyIcon from '~/components/TechnologyIcon.vue'
import { useCatalogMotion } from '~/composables/useCatalogMotion'
import snapshot from '~/data/github-stats.json'
import { projectMedia, type Screenshot } from '~/data/project-media'
import { profile } from '~/data/profile'
import { repositoriesFor, type RepositoryStats } from '~/data/repositories'
import { showcase, type ProjectName } from '~/data/showcase'
import { reducedMotion } from '~/utils/window-motion'

const { open } = useDesktop()
const { catalog, rearrange, captureCover } = useCatalogMotion()
const motionPreference = import.meta.client ? window.matchMedia(reducedMotion) : undefined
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
const heading = ref<HTMLHeadingElement>()
const searchInput = ref<HTMLInputElement>()
const backButton = ref<HTMLButtonElement>()
let returnTarget: HTMLButtonElement | undefined
let catalogScroll = 0

const entry = computed(() => (selectedName.value ? backButton.value : heading.value))
defineExpose({ entry })

const matches = computed(() => {
  const term = query.value.trim().toLowerCase()
  return projects.filter((project) => {
    const inCategory = category.value === 'Все' || category.value === project.details.category
    return inCategory && project.searchText.includes(term)
  })
})

watch(matches, rearrange)

function lightBorder(event: PointerEvent) {
  const card = event.currentTarget
  if (
    selectedName.value ||
    event.pointerType !== 'mouse' ||
    !(card instanceof HTMLElement) ||
    motionPreference?.matches
  ) {
    return
  }

  // Проецируем курсор на ближайшую сторону, чтобы свет был виден и в центре карточки.
  const { left, top, width, height } = card.getBoundingClientRect()
  let x = event.clientX - left
  let y = event.clientY - top
  if (Math.min(x, width - x) < Math.min(y, height - y)) {
    x = x < width / 2 ? 0 : width
  } else {
    y = y < height / 2 ? 0 : height
  }
  card.style.setProperty('--edge-point', `${x}px ${y}px`)
}

function clearBorder(event: PointerEvent) {
  if (event.currentTarget instanceof HTMLElement) {
    event.currentTarget.style.removeProperty('--edge-point')
  }
}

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
  const reveal = captureCover(returnTarget)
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
  reveal()
}

async function showCatalog() {
  const reveal = captureCover(returnTarget)
  selectedName.value = undefined
  await nextTick()

  const viewport = returnTarget?.closest('.content, #classic')
  if (viewport) {
    viewport.scrollTop = catalogScroll
  }
  returnTarget?.focus({ preventScroll: true })
  returnTarget = undefined
  reveal()
}
</script>

<template>
  <div ref="catalog" class="catalog">
    <div v-show="!selectedName" class="heading">
      <div class="result-count" aria-live="polite" aria-atomic="true">
        <h2 ref="heading" tabindex="-1">Проекты</h2>
        <RollingNumber :value="matches.length" />
      </div>
    </div>
    <div v-show="!selectedName" class="filters">
      <div class="row" role="group" aria-label="Категории проектов">
        <button
          v-for="item in categories"
          :key="item"
          :aria-pressed="category === item"
          @click="category = item"
        >
          <span v-if="category === item" class="highlight" aria-hidden="true" />
          {{ item }}
        </button>
      </div>
      <input
        ref="searchInput"
        v-model="query"
        type="search"
        aria-label="Поиск проектов"
        placeholder="Название или стек"
      />
      <div v-if="!matches.length" class="row empty">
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
        @pointermove="lightBorder"
        @pointerleave="clearBorder"
        @pointercancel="clearBorder"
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
            <button
              v-if="selectedName === project.name && 'app' in project"
              @click="open(project.app)"
            >
              Открыть терминал →
            </button>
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
          <ProjectDemo :name="project.name" />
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
  margin-bottom: 12px;
}

.heading h2 {
  margin: 0;
  color: var(--text);
  font: 700 24px/1.2 var(--mono);
}

.result-count {
  display: flex;
  align-items: baseline;
  gap: 8px;
  color: var(--mint);
  font: 600 16px/1 var(--mono);
}

.filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.filters input {
  width: 100%;
  min-width: 0;
  height: 40px;
  padding: 7px 12px;
  font-size: 16px;
  border: 1px solid var(--frame);
}

.filters input::placeholder {
  color: var(--sub);
  opacity: 1;
}

@container (min-width: 660px) {
  .filters {
    grid-template-columns: max-content minmax(0, 390px);
    justify-content: space-between;
  }

  .empty {
    grid-column: 1 / -1;
  }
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
  position: relative;
  z-index: 1;
  color: var(--mint);
}

.highlight {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: color-mix(in srgb, var(--mint) 12%, transparent);
  border: 1px solid var(--mint);
  border-radius: inherit;
}

.cards {
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 16px;
  overflow: clip;
  overflow-clip-margin: 12px;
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
  .card:not(.expanded) {
    position: relative;
  }

  .card:not(.expanded, [inert] *):hover::after {
    content: '';
    position: absolute;
    inset: -1px;
    padding: 2px;
    border-radius: inherit;
    pointer-events: none;
    background: radial-gradient(
      circle 92px at var(--edge-point, -100px -100px),
      var(--text),
      var(--project-color) 38%,
      transparent
    );
    mask:
      linear-gradient(white 0 0) content-box,
      linear-gradient(white 0 0);
    mask-composite: exclude;
  }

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
  .result-count .counter,
  .symbol {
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
