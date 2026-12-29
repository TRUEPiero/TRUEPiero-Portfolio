<script setup lang="ts">
import { profile, skillGroups } from '~/data/profile'

const { open, classic } = useDesktop()
</script>

<template>
  <div class="hero">
    <div>
      <small>{{ profile.role }}</small>
      <h1>{{ profile.name }}</h1>
      <p>{{ profile.bio }}</p>
      <div class="row">
        <button v-if="!classic" class="primary" @click="open('projects')">Проекты →</button>
        <button @click="open('lab')">DevLab</button>
        <a :href="profile.github" target="_blank" rel="noopener">GitHub ↗</a>
      </div>
      <div class="contacts">
        <a :href="'mailto:' + profile.email">{{ profile.email }}</a>
        <a :href="profile.telegram.url" target="_blank" rel="noopener">
          Telegram {{ profile.telegram.handle }} ↗
        </a>
      </div>
      <dl class="skills" aria-label="Стек технологий">
        <div v-for="(skills, label) in skillGroups" :key="label">
          <dt>{{ label }}</dt>
          <dd>{{ skills.join(' · ') }}</dd>
        </div>
      </dl>
    </div>
    <ComputerArt />
  </div>
</template>

<style scoped>
.hero small {
  font-size: 15px;
}

.hero h1 {
  margin: 6px 0;
  font-size: clamp(36px, 6cqw, 64px);
}

.hero p {
  margin: 0 0 12px;
  font-size: 15px;
}

.hero .row > * {
  padding: 9px clamp(7px, 1.5cqw, 12px);
  font-size: clamp(14px, 1.5cqw, 15px);
}

.skills {
  display: grid;
  gap: 6px;
  margin: 14px 0 0;
  padding-top: 10px;
  border-top: 1px solid var(--line);
  color: var(--sub);
  font: 14px/1.4 system-ui;
}

.skills dt {
  display: inline;
  margin-right: 8px;
  color: var(--text);
  font-weight: 600;
}

.skills dd {
  display: inline;
  margin: 0;
}

.contacts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
  margin-top: 10px;
  font-size: 14px;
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
