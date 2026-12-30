<script setup lang="ts">
import type { ProjectName, showcase } from '~/data/showcase'

defineProps<{ details: (typeof showcase)[ProjectName] }>()
</script>

<template>
  <div class="breakdown">
    <h4>Возможности</h4>
    <ul class="features">
      <li v-for="feature in details.features" :key="feature">{{ feature }}</li>
    </ul>
    <div class="architecture">
      <h4>Архитектура</h4>
      <ol>
        <li v-for="step in details.steps" :key="step">{{ step }}</li>
      </ol>
      <p v-if="!details.challenge">{{ details.decision }}</p>
    </div>
    <div v-if="details.challenge" class="engineering">
      <div>
        <h4>Задача</h4>
        <p>{{ details.challenge }}</p>
      </div>
      <div class="solution">
        <h4>Решение</h4>
        <p>{{ details.decision }}</p>
      </div>
    </div>
    <div v-if="details.extraStack.length" class="extra-stack">
      <h4>Также в проекте</h4>
      <ul>
        <li v-for="technology in details.extraStack" :key="technology">{{ technology }}</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.breakdown {
  grid-column: 1 / -1;
  border-top: 1px solid var(--line);
  padding-top: 20px;
}

h4 {
  margin: 0 0 10px;
  font-size: 17px;
  letter-spacing: -0.02em;
}

ul,
ol {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 0;
  margin: 0 0 22px;
  gap: 24px;
  list-style: none;
  font-size: 14px;
}

.features li {
  padding-left: 20px;
  position: relative;
}

.features li::before {
  content: '✓';
  position: absolute;
  left: 0;
  color: var(--mint);
}

ol li {
  position: relative;
  display: grid;
  place-items: center;
  padding: 12px 8px;
  text-align: center;
  background: var(--bg);
  color: var(--mint);
  font: 14px/1.5 var(--mono);
  border: 1px solid var(--line);
  border-radius: 6px;
}

ol li + li::before {
  content: '→';
  position: absolute;
  left: -13px;
  top: 50%;
  transform: translate(-50%, -50%);
}

.engineering {
  display: grid;
  grid-template-columns: 2fr 3fr;
  gap: 20px;
}

.engineering > div {
  padding-left: 14px;
  border-left: 2px solid var(--frame);
}

.engineering .solution {
  border-color: var(--mint);
}

.extra-stack {
  margin-top: 22px;
}

.extra-stack ul {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
}

.extra-stack li {
  padding: 4px 8px;
  border: 1px solid var(--line);
  border-radius: 5px;
  background: var(--bg);
  font: 12px/1.4 var(--mono);
}

p {
  margin: 0;
  font-size: 15px;
}

@container (max-width: 580px) {
  .features,
  ol,
  .engineering {
    grid-template-columns: minmax(0, 1fr);
  }

  .features {
    gap: 8px;
  }

  ol li + li::before {
    content: '↓';
    left: 50%;
    top: -13px;
  }
}

@media print {
  .breakdown {
    display: none;
  }
}
</style>
