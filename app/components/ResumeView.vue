<script setup lang="ts">
import { profile } from '~/data/profile'

defineProps<{ classic?: boolean }>()

function printResume() {
  window.print()
}
</script>

<template>
  <div>
    <ProfileIntro v-if="classic" />
    <template v-else>
      <h2>{{ profile.name }} · {{ profile.role }}</h2>
      <p>{{ profile.bio }}</p>
    </template>
    <ProjectList />
    <h2>Стек</h2>
    <div class="row">
      <span v-for="skill in profile.skills" :key="skill" class="tag">{{ skill }}</span>
    </div>
    <p v-for="line in profile.experience" :key="line">{{ line }}</p>
    <p>
      <a :href="profile.github">{{ profile.github }}</a>
      <a v-if="profile.email" :href="'mailto:' + profile.email">{{ profile.email }}</a>
    </p>
    <button @click="printResume">Печать / PDF</button>
  </div>
</template>
