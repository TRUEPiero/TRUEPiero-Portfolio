<script setup lang="ts">
import { convertJson } from '~/utils/demo-json'

const formats = ['TypeScript', 'Zod'] as const
const maxLength = 2000
const example = `{
  "id": 42,
  "name": "Луна",
  "tags": ["кот", "рыжий"],
  "active": true
}`

const inputId = useId()
const hintId = useId()
const errorId = useId()
const input = ref(example)
const format = ref<(typeof formats)[number]>('TypeScript')

const result = computed(() => {
  try {
    return { code: convertJson(input.value, format.value) }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Не удалось преобразовать JSON.' }
  }
})

function resetExample() {
  input.value = example
  format.value = 'TypeScript'
}
</script>

<template>
  <div class="json-demo">
    <div class="panes">
      <div class="pane">
        <div class="toolbar">
          <label :for="inputId">Исходный JSON</label>
          <button type="button" class="reset" @click="resetExample">Сбросить</button>
        </div>
        <textarea
          :id="inputId"
          v-model="input"
          :maxlength="maxLength"
          :aria-invalid="Boolean(result.error)"
          :aria-describedby="result.error ? errorId : hintId"
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
          rows="6"
        />
        <div :id="hintId" class="hint">
          <span>До 6 уровней вложенности</span>
          <span>{{ input.length }} / {{ maxLength }}</span>
        </div>
      </div>
      <div class="pane">
        <div class="toolbar">
          <strong>Результат</strong>
          <div class="formats" role="group" aria-label="Формат результата">
            <button
              v-for="option in formats"
              :key="option"
              type="button"
              :aria-pressed="format === option"
              @click="format = option"
            >
              {{ option }}
            </button>
          </div>
        </div>
        <div v-if="result.error" :id="errorId" class="error" role="alert">
          {{ result.error }}
        </div>
        <pre v-else tabindex="0" role="region" aria-label="Результат">{{ result.code }}</pre>
      </div>
    </div>
  </div>
</template>

<style scoped>
.json-demo {
  container-type: inline-size;
  min-width: 0;
  --ink: color-mix(in srgb, var(--project-color) 45%, var(--text));
}

.panes {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  font-size: 14px;
}

.pane {
  min-width: 0;
}

.toolbar,
.hint {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.toolbar {
  margin-bottom: 8px;
  font-weight: 600;
}

.formats {
  display: flex;
  gap: 4px;
}

.toolbar button {
  padding: 6px 8px;
  min-height: 40px;
  font: 600 13px var(--mono);
}

.toolbar .reset {
  color: var(--mint);
  background: transparent;
}

.formats [aria-pressed='true'] {
  background: var(--mint);
  color: var(--primary-text);
}

textarea,
pre,
.error {
  display: block;
  width: 100%;
  margin: 0;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text);
  overflow-wrap: anywhere;
}

textarea,
pre {
  height: 184px;
  overflow: auto;
  font: 14px/1.5 var(--mono);
}

textarea {
  resize: vertical;
  min-height: 120px;
  caret-color: var(--mint);
}

pre {
  color: var(--ink);
  border-left: 3px solid var(--project-color);
  white-space: pre-wrap;
}

.hint {
  margin-top: 6px;
  color: var(--sub);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

textarea[aria-invalid='true'],
.error {
  border-color: color-mix(in srgb, #f67565 65%, var(--text));
}

.error {
  background: color-mix(in srgb, #f67565 8%, var(--card));
}

@container (min-width: 600px) {
  .panes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (pointer: coarse) {
  textarea {
    font-size: 16px;
  }
}
</style>
