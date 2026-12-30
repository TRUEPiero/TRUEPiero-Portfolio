<script setup lang="ts">
const initialSlot = { time: '18:00', occupied: [2, 4] }
const times = [
  initialSlot,
  { time: '19:30', occupied: [1, 3, 5] },
  { time: '21:00', occupied: [2, 6] },
]

const tables = [
  { id: 1, seats: 2, location: 'У окна' },
  { id: 2, seats: 4, location: 'У окна' },
  { id: 3, seats: 2, location: 'У окна' },
  { id: 4, seats: 4, location: 'У входа' },
  { id: 5, seats: 6, location: 'В центре зала' },
  { id: 6, seats: 4, location: 'У сцены' },
] as const

type Table = (typeof tables)[number]

// Два боковых стула есть у каждого стола. Остальные стоят парами напротив друг друга.
const chairColumns = { 2: [], 4: [31], 6: [19, 43] }
const slot = ref(initialSlot)
const selected = ref<Table>()

function chooseTime(next: (typeof times)[number]) {
  slot.value = next
  if (selected.value && next.occupied.includes(selected.value.id)) {
    selected.value = undefined
  }
}

function capacity(table: Table) {
  return table.seats === 6 ? '6 мест' : `${table.seats} места`
}

function tableLabel(table: Table) {
  const status = slot.value.occupied.includes(table.id) ? 'занят' : 'свободен'
  return `Стол ${table.id}, ${capacity(table)}, ${table.location}, ${status}`
}
</script>

<template>
  <div class="restaurant">
    <div class="layout">
      <div class="schedule">
        <strong>Время визита</strong>
        <div class="times" role="group" aria-label="Время визита">
          <button
            v-for="option in times"
            :key="option.time"
            type="button"
            :aria-pressed="slot.time === option.time"
            @click="chooseTime(option)"
          >
            {{ option.time }}
          </button>
        </div>
      </div>

      <div class="floor">
        <div class="windows">Окна</div>
        <div class="tables" role="group" aria-label="План зала">
          <button
            v-for="table in tables"
            :key="table.id"
            class="table"
            type="button"
            :disabled="slot.occupied.includes(table.id)"
            :aria-pressed="selected?.id === table.id"
            :aria-label="tableLabel(table)"
            @click="selected = table"
          >
            <svg viewBox="0 0 80 76" aria-hidden="true">
              <g class="chairs">
                <rect x="3" y="29" width="8" height="18" rx="3" />
                <rect x="69" y="29" width="8" height="18" rx="3" />
                <g v-for="x in chairColumns[table.seats]" :key="x">
                  <rect :x="x" y="1" width="18" height="8" rx="3" />
                  <rect :x="x" y="67" width="18" height="8" rx="3" />
                </g>
              </g>
              <rect x="15" y="13" width="50" height="50" :rx="table.seats === 2 ? 25 : 9" />
              <text x="40" y="46" text-anchor="middle">{{ table.id }}</text>
            </svg>
          </button>
        </div>
        <div class="landmarks" aria-hidden="true">
          <span>↑ Вход</span>
          <span class="stage">Сцена</span>
        </div>
      </div>

      <div class="selection">
        <div class="legend">
          <span>Свободен</span>
          <span>Занят</span>
        </div>
        <div class="choice" role="status" aria-atomic="true">
          <strong v-if="selected">Стол {{ selected.id }} · {{ slot.time }}</strong>
          <strong v-else>
            Свободно {{ tables.length - slot.occupied.length }} из {{ tables.length }}
          </strong>
          <span v-if="selected">{{ selected.location }} · {{ capacity(selected) }}</span>
          <span v-else>Выберите стол на плане</span>
        </div>
        <span>Демо. Бронь не создаётся.</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.restaurant {
  container-type: inline-size;
  min-width: 0;
  --warm: color-mix(in srgb, var(--project-color) 45%, var(--text));
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  font-size: 14px;
}

.times,
.tables {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.times {
  margin-top: 8px;
}

.times button {
  min-height: 40px;
  padding: 4px;
  border: 1px solid var(--line);
  font: 600 14px var(--mono);
}

.times button[aria-pressed='true'] {
  background: var(--mint);
  color: var(--primary-text);
}

.floor {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  padding: 8px;
  color: var(--warm);
  font: 13px/1.5 var(--mono);
  background: radial-gradient(var(--line) 0.8px, transparent 1px) center / 14px 14px var(--bg);
  border: 1px solid var(--line);
  border-radius: 12px;
}

.windows,
.landmarks {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-inline: 8px;
}

.windows::before,
.windows::after {
  content: '';
  flex: 1;
  height: 4px;
  border-block: 1px solid currentColor;
}

.stage {
  padding: 4px 12px;
  border: 1px solid var(--line);
  border-radius: 16px 16px 2px 2px;
  background: var(--card);
}

.tables .table {
  justify-self: center;
  width: min(100%, 96px);
  padding: 0;
  color: var(--mint);
  background: transparent;
}

.table svg {
  display: block;
  width: 100%;
  fill: color-mix(in srgb, currentColor 12%, var(--bg));
  stroke: currentColor;
  stroke-width: 2;
}

.chairs {
  fill: currentColor;
  stroke: none;
}

.table text {
  font: 700 24px var(--mono);
  fill: currentColor;
  stroke: none;
}

.table:disabled {
  color: var(--sub);
  cursor: not-allowed;
  stroke-dasharray: 4 4;
  box-shadow: none;
  filter: none;
}

.table:enabled:is(:hover, :focus-visible) svg {
  fill: color-mix(in srgb, var(--mint) 22%, var(--bg));
}

.tables .table[aria-pressed='true'] svg {
  fill: var(--mint);
}

.table[aria-pressed='true'] text {
  fill: var(--primary-text);
}

.selection {
  display: grid;
  gap: 12px;
  color: var(--sub);
  font-size: 13px;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
}

.legend span::before {
  content: '';
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 6px;
  border: 1px solid var(--mint);
  border-radius: 3px;
}

.legend span + span::before {
  border: 1px dashed currentColor;
}

.choice {
  display: grid;
  gap: 4px;
  padding-left: 12px;
  border-left: 2px solid var(--project-color);
  font-size: 14px;
}

.choice strong {
  color: var(--text);
  font-size: 16px;
}

@container (min-width: 560px) {
  .layout {
    grid-template-columns: minmax(0, 1.5fr) minmax(228px, 1fr);
    gap: 20px;
    align-content: center;
  }

  .floor {
    grid-area: 1 / 1 / 3 / 2;
    padding: 16px;
  }

  .schedule {
    align-self: end;
  }

  .selection {
    align-self: start;
  }
}
</style>
