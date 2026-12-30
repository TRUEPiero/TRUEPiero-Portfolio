<script setup lang="ts">
const props = defineProps<{ languages: Record<string, number> }>()

const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })
const goldenAngle = 137.5
const bar = ref<HTMLElement>()
const hasAppeared = ref(false)
const hovered = ref<string>()
const focused = ref<string>()
const selected = ref<string>()
const active = computed(() => hovered.value ?? focused.value ?? selected.value)

const shares = computed(() => {
  const entries = Object.entries(props.languages)
    .filter(([, bytes]) => bytes > 0)
    .sort((a, b) => b[1] - a[1])
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0)
  return entries.map(([name, bytes], index) => {
    const share = (bytes / total) * 100
    return {
      name,
      share,
      text: share < 0.1 ? '<0,1%' : percent.format(share) + '%',
      color: `hsl(${155 + index * goldenAngle} 65% 58%)`,
    }
  })
})

function preview(name: string, event: PointerEvent) {
  if (event.pointerType !== 'touch') {
    hovered.value = name
  }
}

function focusLanguage(name: string) {
  hovered.value = undefined
  focused.value = name
}

function toggleLanguage(name: string, event: MouseEvent) {
  if (event.detail > 0) {
    focused.value = undefined
  }
  selected.value = selected.value === name ? undefined : name
}

watch(bar, (element, _, onCleanup) => {
  hasAppeared.value = false
  if (!element || !('IntersectionObserver' in window)) {
    return
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      hasAppeared.value = true
      observer.disconnect()
    }
  })
  observer.observe(element)
  onCleanup(() => observer.disconnect())
})
</script>

<template>
  <template v-if="shares.length">
    <div ref="bar" class="bar" :class="{ filled: hasAppeared }" aria-hidden="true">
      <span
        v-for="language in shares"
        :key="language.name"
        :class="{ active: active === language.name, muted: active && active !== language.name }"
        :style="{ width: language.share + '%', background: language.color }"
        @pointerenter="preview(language.name, $event)"
        @pointerleave="hovered = undefined"
        @click="toggleLanguage(language.name, $event)"
      />
    </div>
    <ul aria-label="Доли языков по объёму кода в байтах">
      <li v-for="language in shares" :key="language.name">
        <button
          type="button"
          :class="{ active: active === language.name }"
          :aria-pressed="selected === language.name"
          @pointerenter="preview(language.name, $event)"
          @pointerleave="hovered = undefined"
          @focus="focusLanguage(language.name)"
          @blur="focused = undefined"
          @click="toggleLanguage(language.name, $event)"
          @keydown.esc="selected = undefined"
        >
          <i :style="{ background: language.color }" aria-hidden="true" />
          {{ language.name }} <span>{{ language.text }}</span>
        </button>
      </li>
    </ul>
  </template>
  <span v-else>Нет данных о языках</span>
</template>

<style scoped>
.bar {
  position: relative;
  display: flex;
  padding-block: 8px;
  overflow: hidden;
}

.bar span {
  position: relative;
  height: 10px;
  cursor: pointer;
}

.bar span:first-child {
  border-radius: 5px 0 0 5px;
}

.bar span:last-child {
  border-top-right-radius: 5px;
  border-bottom-right-radius: 5px;
}

/* Увеличиваем область касания по высоте, сохраняя ширину каждой доли. */
.bar span::before {
  content: '';
  position: absolute;
  inset: -8px 0;
}

.muted {
  opacity: 0.35;
}

/* Для доли меньше пикселя показываем метку над её точным положением. */
.bar .active::after {
  content: '';
  position: absolute;
  left: 50%;
  top: -3px;
  transform: translateX(-50%);
  width: 100%;
  min-width: 10px;
  height: 16px;
  border-radius: 3px;
  background: inherit;
  outline: 2px solid var(--text);
  z-index: 1;
  pointer-events: none;
}

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
  color: var(--text);
}

li {
  max-width: 100%;
}

li button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  max-width: 100%;
  padding: 4px 6px;
  background: transparent;
  overflow-wrap: anywhere;
}

li button.active {
  background: var(--card);
  box-shadow: inset 0 0 0 1px var(--frame);
}

button[aria-pressed='true'] i {
  outline: 1px solid var(--text);
  outline-offset: 2px;
}

li span {
  color: var(--sub);
  font-family: var(--mono);
  white-space: nowrap;
}

li .active span {
  color: var(--mint);
}

i {
  flex: 0 0 9px;
  height: 9px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px #0002;
}

@media (pointer: coarse) {
  li button {
    min-height: 40px;
  }
}

@media (prefers-reduced-motion: no-preference) {
  /* Снимаем маску, не меняя размеры сегментов и доступную для касания область. */
  .bar.filled:not(.dock-preview *)::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--bg);
    transform-origin: right;
    pointer-events: none;
    animation: fill-bar 360ms ease-out;
    transform: scaleX(0);
  }

  .bar:has(.active)::after {
    opacity: 0;
  }
}

@keyframes fill-bar {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}
</style>
