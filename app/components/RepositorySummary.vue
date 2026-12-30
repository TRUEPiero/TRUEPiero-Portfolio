<script setup lang="ts">
import RepositoryDate from '~/components/RepositoryDate.vue'

import type { RepositoryStats } from '~/data/repositories'

const props = defineProps<{
  repositories: { label: string; stats: RepositoryStats | undefined }[]
}>()

const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
const goldenAngle = 137.5

function languageShares(languages: Record<string, number>) {
  const entries = Object.entries(languages)
    .filter(([, bytes]) => bytes > 0)
    .sort((a, b) => b[1] - a[1])
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0)
  return entries.map(([name, bytes], index) => {
    const share = (bytes / total) * 100
    return {
      name,
      share,
      text: share < 0.1 ? '<0,1%' : percent.format(share) + '%',
      color: `hsl(${155 + index * goldenAngle} 65% 58%)`,
    }
  })
}

const summaries = computed(() =>
  props.repositories.map(({ label, stats }) => ({
    label,
    stats,
    languages: stats ? languageShares(stats.languages) : [],
  })),
)
</script>

<template>
  <div class="repositories">
    <h4>Статистика GitHub</h4>
    <div class="reports">
      <article v-for="{ label, stats, languages } in summaries" :key="label" :aria-label="label">
        <h5>{{ label }}</h5>
        <template v-if="stats">
          <div class="dates">
            <span>
              Последний коммит
              <RepositoryDate v-if="stats.lastCommit" :value="stats.lastCommit" />
              <template v-else>—</template>
            </span>
            <span>Собрано <RepositoryDate :value="stats.collectedAt" /></span>
          </div>
          <dl>
            <div>
              <dt>Звёзды</dt>
              <dd>{{ stats.stars }}</dd>
            </div>
            <div>
              <dt>Форки</dt>
              <dd>{{ stats.forks }}</dd>
            </div>
            <div>
              <dt>Коммиты основной ветки</dt>
              <dd>{{ stats.commits }}</dd>
            </div>
            <div>
              <dt>Лицензия</dt>
              <dd>{{ stats.license ?? 'Не указана' }}</dd>
            </div>
          </dl>
          <template v-if="languages.length">
            <div class="bar" aria-hidden="true">
              <span
                v-for="language in languages"
                :key="language.name"
                :style="{ width: language.share + '%', background: language.color }"
              />
            </div>
            <ul aria-label="Доли языков по объёму кода в байтах">
              <li v-for="language in languages" :key="language.name">
                <i :style="{ background: language.color }" />
                {{ language.name }} <span>{{ language.text }}</span>
              </li>
            </ul>
          </template>
          <span v-else>Нет данных о языках</span>
        </template>
        <span v-else>Статистика пока недоступна</span>
      </article>
    </div>
  </div>
</template>

<style scoped>
.repositories {
  grid-column: 1 / -1;
  padding-top: 20px;
  border-top: 1px solid var(--line);
}

h4 {
  margin: 0 0 10px;
  font-size: 17px;
}

.reports {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
  gap: 12px;
}

article {
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--bg);
  color: var(--sub);
  font-size: 13px;
}

h5 {
  margin: 0 0 4px;
  color: var(--text);
  font-size: 15px;
}

.dates,
dl,
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
}

dl {
  margin: 14px 0;
  gap: 10px 24px;
}

dd {
  margin: 2px 0 0;
  color: var(--text);
  font: bold 15px/1.4 var(--mono);
}

.bar {
  display: flex;
  height: 7px;
  overflow: hidden;
  border-radius: 4px;
}

ul {
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
  color: var(--text);
}

li span {
  color: var(--sub);
  font-family: var(--mono);
}

i {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px #0002;
}

@media print {
  .repositories {
    display: none;
  }
}
</style>
