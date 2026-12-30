<template>
  <div class="classic-page">
    <ProfileIntro />
    <ProjectList />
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
