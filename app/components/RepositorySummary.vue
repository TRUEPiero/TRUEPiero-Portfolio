<script setup lang="ts">
import RepositoryDate from '~/components/RepositoryDate.vue'
import RepositoryLanguages from '~/components/RepositoryLanguages.vue'
import RollingNumber from '~/components/RollingNumber.vue'

import type { RepositoryStats } from '~/data/repositories'

defineProps<{
  repositories: { label: string; stats: RepositoryStats | undefined }[]
}>()
</script>

<template>
  <div class="repositories">
    <h4>Статистика GitHub</h4>
    <div class="reports">
      <article v-for="{ label, stats } in repositories" :key="label" :aria-label="label">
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
              <dd><RollingNumber :value="stats.stars" /></dd>
            </div>
            <div>
              <dt>Форки</dt>
              <dd><RollingNumber :value="stats.forks" /></dd>
            </div>
            <div>
              <dt>Коммиты основной ветки</dt>
              <dd><RollingNumber :value="stats.commits" /></dd>
            </div>
            <div>
              <dt>Лицензия</dt>
              <dd>{{ stats.license ?? 'Не указана' }}</dd>
            </div>
          </dl>
          <RepositoryLanguages :languages="stats.languages" />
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
dl {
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

@media print {
  .repositories {
    display: none;
  }
}
</style>
