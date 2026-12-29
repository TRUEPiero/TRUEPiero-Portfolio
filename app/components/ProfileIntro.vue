<script setup lang="ts">
import { profile } from '~/data/profile'

const { open, classic } = useDesktop()
</script>

<template>
  <div class="hero">
    <div>
      <small>{{ profile.role }}</small>
      <h1>{{ profile.name }}</h1>
      <p>{{ profile.bio }}</p>
      <div class="skills" role="group" aria-label="Стек технологий">
        <span v-for="skill in profile.skills" :key="skill" class="tag">{{ skill }}</span>
      </div>
      <div class="row">
        <button v-if="!classic" class="primary" @click="open('projects')">Проекты →</button>
        <button @click="open('lab')">DevLab</button>
        <a :href="profile.github" target="_blank" rel="noopener">GitHub ↗</a>
      </div>
      <div class="contacts">
        <a :href="'mailto:' + profile.email">{{ profile.email }}</a>
      </div>
    </div>
    <ComputerArt />
  </div>
</template>

<style scoped>
.hero h1 {
  margin: 10px 0;
}

.hero p {
  margin-bottom: 16px;
}

.skills .tag {
  font-size: 13px;
  padding: 4px 8px;
}

.skills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 18px;
}

.contacts {
  margin-top: 16px;
  overflow-wrap: anywhere;
}

.hero .contacts a {
  display: inline;
  font: inherit;
  color: var(--mint);
  border: none;
  padding: 0;
}
</style>
