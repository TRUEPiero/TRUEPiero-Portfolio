<script setup lang="ts">
import { applyOperation } from '~/utils/demo-balance'

const initialKopecks = 1_250_000
const balance = ref(initialKopecks)
const amount = ref('')
const kind = ref<'income' | 'expense'>('income')
const error = ref('')
const errorId = useId()

// Даже у предельных сумм копейки не должны округляться при переводе в рубли.
const formattedBalance = computed(() => {
  const absolute = Math.abs(balance.value)
  const rubles = Math.floor(absolute / 100).toLocaleString('ru-RU')
  const kopecks = String(absolute % 100).padStart(2, '0')
  return `${balance.value < 0 ? '−' : ''}${rubles},${kopecks} ₽`
})

function submit() {
  try {
    balance.value = applyOperation(balance.value, amount.value, kind.value)
    amount.value = ''
    error.value = ''
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'Не удалось изменить баланс.'
  }
}

function reset() {
  balance.value = initialKopecks
  kind.value = 'income'
  amount.value = ''
  error.value = ''
}
</script>

<template>
  <div class="holder">
    <div class="wallet">
      <div class="caption">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 10V7H5a2 2 0 0 1 0-4h12v4M3 5v13a2 2 0 0 0 2 2h15v-4" />
          <path d="M22 10h-6a3 3 0 0 0 0 6h6zM16 13h1" />
        </svg>
        Баланс кассы
      </div>
      <output aria-label="Баланс кассы">{{ formattedBalance }}</output>
    </div>

    <form
      aria-label="Операция в кассе"
      autocomplete="off"
      @submit.prevent="submit"
      @reset.prevent="reset"
    >
      <div class="choice" role="group" aria-label="Тип операции">
        <button type="button" :aria-pressed="kind === 'income'" @click="kind = 'income'">
          Доход
        </button>
        <button type="button" :aria-pressed="kind === 'expense'" @click="kind = 'expense'">
          Расход
        </button>
      </div>
      <label>
        Сумма, ₽
        <input
          v-model="amount"
          type="text"
          inputmode="decimal"
          placeholder="125,50"
          :aria-invalid="Boolean(error)"
          :aria-describedby="error ? errorId : undefined"
          @input="error = ''"
        />
      </label>
      <span v-if="error" :id="errorId" role="alert">{{ error }}</span>
      <div class="buttons">
        <button type="submit">Применить</button>
        <button type="reset">Сбросить</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.holder {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 16px;
  font-size: 14px;
}

.wallet {
  display: grid;
  align-content: center;
  gap: 12px;
  padding: clamp(14px, 3cqw, 24px);
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--project-color) 36%, var(--line));
  background: linear-gradient(
    120deg,
    color-mix(in srgb, var(--project-color) 12%, var(--bg)),
    var(--bg)
  );
}

.caption {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--sub);
}

svg {
  width: 22px;
  stroke: var(--mint);
  stroke-width: 1.6;
  stroke-linejoin: round;
  stroke-linecap: round;
  fill: none;
}

output {
  overflow-wrap: anywhere;
  font: 700 clamp(22px, 4cqw, 32px)/1.2 var(--mono);
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

form,
label {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  min-width: 0;
}

form {
  gap: 12px;
}

.choice,
.buttons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

input,
.holder button {
  min-height: 42px;
  padding: 8px;
  border: 1px solid var(--line);
  background: var(--bg);
}

input {
  min-width: 0;
  font: 16px/1.4 var(--mono);
  border-color: var(--frame);
}

[role='alert'] {
  color: color-mix(in srgb, #f05b63 45%, var(--text));
}

[aria-invalid='true'] {
  border-color: #f05b63;
}

.choice [aria-pressed='true'] {
  color: var(--mint);
  border-color: var(--mint);
  background: color-mix(in srgb, var(--mint) 9%, var(--card));
  font-weight: 700;
}

.buttons [type='submit'] {
  background: var(--mint);
  color: var(--primary-text);
  font-weight: 700;
}
</style>
