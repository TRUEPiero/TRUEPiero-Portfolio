<script setup lang="ts">
import ProfileIntro from '~/components/ProfileIntro.vue'
import ProjectList from '~/components/ProjectList.vue'
import { reducedMotion } from '~/utils/window-motion'

const viewport = ref<HTMLElement>()
const projects = ref<InstanceType<typeof ProjectList>>()

function showProjects() {
  const view = viewport.value
  const target = projects.value?.entry
  if (!view || !target) {
    return
  }
  const inset = 16
  const top =
    view.scrollTop + target.getBoundingClientRect().top - view.getBoundingClientRect().top - inset
  target.focus({ preventScroll: true })
  view.scrollTo({ top, behavior: matchMedia(reducedMotion).matches ? 'instant' : 'smooth' })
}
</script>

<template>
  <div ref="viewport" class="classic-page">
    <ProfileIntro classic @projects="showProjects" />
    <ProjectList ref="projects" />
  </div>
</template>

<style scoped>
.classic-page {
  container-type: inline-size;
}

#classic .hero {
  position: relative;
  min-height: auto;
  padding: 8px 0 32px;
  margin-bottom: 32px;
  border-bottom: 1px solid var(--frame);
}

#classic .hero::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  width: 64px;
  height: 3px;
  background: var(--mint);
}

#classic :deep(.heading h2) {
  margin-top: 0;
}

@container (max-width: 760px) {
  #classic .hero {
    padding: 0 0 24px;
    margin-bottom: 24px;
  }
}
</style>
