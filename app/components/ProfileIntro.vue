<script setup lang="ts">
import { profile } from '~/data/profile'
const { open } = useDesktop()
</script>
<template>
  <div class="hero">
    <div>
      <small>● {{ profile.role }}</small>
      <h1>{{ profile.name }}</h1>
      <p>{{ profile.bio }}</p>
      <div class="row">
        <button class="primary" @click="open('projects')">Проекты →</button>
        <button @click="open('lab')">Запустить Lab</button>
        <a :href="profile.github" target="_blank" rel="noopener">GitHub ↗</a>
      </div>
    </div>
    <ComputerArt />
  </div>
</template>
