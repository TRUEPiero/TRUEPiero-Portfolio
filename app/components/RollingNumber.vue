<script setup lang="ts">
const props = defineProps<{ value: number }>()

const counter = ref<HTMLElement>()
const isVisible = ref(false)
const previous = ref('')
let observer: IntersectionObserver | undefined

// Сопоставляем разряды справа, в том числе при переходе через десяток.
const digits = computed(() => {
  const current = String(props.value)
  return Array.from(current, (digit, index) => {
    const place = current.length - index - 1
    const from = previous.value.at(-place - 1)
    return { digit, from, place, changed: digit !== from }
  })
})

watch(
  () => props.value,
  (_, oldValue) => {
    previous.value = isVisible.value ? String(oldValue) : ''
  },
)

onMounted(() => {
  if (!counter.value || !('IntersectionObserver' in window)) {
    return
  }
  observer = new IntersectionObserver((entries) => {
    isVisible.value = Boolean(entries.at(-1)?.isIntersecting)
    if (!isVisible.value) {
      previous.value = ''
    }
  })
  observer.observe(counter.value)
})

onUnmounted(() => observer?.disconnect())
</script>

<template>
  <span ref="counter" class="counter">
    <span v-if="isVisible" :key="value" class="reels" aria-hidden="true">
      <span
        v-for="{ digit, from, place, changed } in digits"
        :key="place"
        :data-from="from"
        :data-to="digit"
        :class="{ changed }"
        :style="{ '--place': place }"
      />
    </span>
    <span class="value">{{ value }}</span>
  </span>
</template>

<style scoped>
.counter {
  display: inline-block;
  position: relative;
  font-variant-numeric: tabular-nums;
}

.reels {
  display: none;
}

/* В документе остаётся одно число для чтения и копирования. */
@media (prefers-reduced-motion: no-preference) {
  .reels {
    position: absolute;
    inset: 0;
    display: flex;
    overflow: hidden;
    pointer-events: none;
  }

  .reels + .value {
    opacity: 0;
  }

  .reels > span {
    position: relative;
    flex: 1;
    text-align: center;
  }

  .reels > span::before {
    content: attr(data-from);
    position: absolute;
    inset: -100% 0 auto;
  }

  .reels > span::after {
    content: attr(data-to);
  }

  .changed:not(.dock-preview *) {
    animation: roll 240ms cubic-bezier(0.2, 0.75, 0.25, 1) backwards;
    animation-delay: min(100ms, calc(var(--place) * 32ms));
  }
}

@keyframes roll {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}
</style>
