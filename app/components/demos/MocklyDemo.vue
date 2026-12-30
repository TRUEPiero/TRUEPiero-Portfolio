<script setup lang="ts">
const scenarios = [
  { label: 'Успех', status: 200, body: { files: ['Бриф.pdf', 'Макет.svg', 'Палитра.json'] } },
  { label: 'Пусто', status: 200, body: { files: [] } },
  { label: 'Ошибка', status: 503, body: { error: 'Service unavailable' } },
] as const

const selected = shallowRef<(typeof scenarios)[number]>(scenarios[0])
</script>

<template>
  <div class="mockly">
    <div class="request">
      <code>GET /api/files</code>
      <div class="scenarios" role="group" aria-label="Сценарий ответа">
        <button
          v-for="scenario in scenarios"
          :key="scenario.label"
          type="button"
          :aria-pressed="selected === scenario"
          @click="selected = scenario"
        >
          {{ scenario.label }}
        </button>
      </div>
    </div>

    <div class="comparison">
      <div class="response">
        <div class="meta">
          <strong :class="{ failed: selected.status >= 400 }">HTTP {{ selected.status }}</strong>
          <span>JSON</span>
        </div>
        <pre>{{ JSON.stringify(selected.body, null, 2) }}</pre>
      </div>
      <div class="files">
        <strong>Файлы проекта</strong>
        <div role="status" aria-atomic="true">
          <p v-if="'error' in selected.body" class="failed">
            Не удалось загрузить файлы. Сервис временно недоступен.
          </p>
          <ul v-else-if="selected.body.files.length">
            <li v-for="file in selected.body.files" :key="file">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 2h7l5 5v11H4zM11 2v5h5M7 11h6M7 14h4" />
              </svg>
              {{ file }}
            </li>
          </ul>
          <p v-else>В проекте пока нет файлов.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mockly {
  --violet: color-mix(in srgb, var(--project-color) 45%, var(--text));
  container-type: inline-size;
  font-size: 14px;
}

.request,
.scenarios,
.meta,
li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.request,
.meta {
  justify-content: space-between;
  flex-wrap: wrap;
}

code,
.meta {
  color: var(--violet);
  font: 600 14px/1.5 var(--mono);
}

.scenarios {
  flex-wrap: wrap;
  gap: 6px;
}

.scenarios button {
  min-height: 40px;
  padding: 8px 12px;
  border: 1px solid var(--line);
}

.scenarios [aria-pressed='true'] {
  background: var(--mint);
  color: var(--primary-text);
  border-color: var(--mint);
}

.comparison {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  margin-top: 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
}

.response,
.files {
  padding: 14px;
  min-width: 0;
}

.response {
  background: var(--bg);
  border-radius: inherit;
}

.meta strong,
svg {
  color: var(--mint);
}

pre {
  margin: 10px 0 0;
  color: var(--text);
  font: 13px/1.55 var(--mono);
}

ul {
  list-style: none;
  padding: 0;
  margin: 8px 0 0;
}

li {
  border-top: 1px solid var(--line);
  padding: 9px 0;
}

svg {
  width: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linejoin: round;
}

.mockly .failed {
  color: color-mix(in srgb, #f05b63 45%, var(--text));
}

@container (max-width: 520px) {
  .comparison {
    grid-template-columns: minmax(0, 1fr);
  }

  .scenarios {
    width: 100%;
  }

  .scenarios button {
    flex: 1;
    padding-inline: 5px;
  }
}
</style>
