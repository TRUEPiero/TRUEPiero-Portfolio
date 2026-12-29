<script setup lang="ts">
import { profile } from '~/data/profile'

const { open } = useDesktop()
</script>

<template>
  <div>
    <h2>Проекты</h2>
    <div class="cards">
      <div v-for="(project, index) in profile.projects" :key="project.name" class="card">
        <small>{{ index + 1 }} / {{ project.stack }}</small>
        <h3>{{ project.name }}</h3>
        <p>{{ project.description }}</p>
        <div class="row">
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
.card {
  display: flex;
  flex-direction: column;
}

.row {
  margin-top: auto;
}
</style>
