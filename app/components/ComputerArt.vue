<script setup lang="ts">
const { open, classic, minimized, leaving } = useDesktop()
const image = ref<HTMLImageElement>()
const isWindow = ref(false)
const isLoaded = ref(false)
const isInView = ref(false)
const isPageVisible = ref(false)
let observer: IntersectionObserver | undefined

// Контур стекла в координатах исходной иллюстрации 900 × 900.
const screenPath = `
  M 304 123
  C 354 114 468 132 511 147
  Q 541 155 542 193
  C 546 250 537 339 523 367
  Q 513 394 478 395
  C 417 398 314 380 278 365
  Q 249 355 245 321
  C 236 263 246 178 262 148
  Q 273 126 304 123 Z
`

const isPowered = computed(
  () =>
    isLoaded.value &&
    isInView.value &&
    isPageVisible.value &&
    !classic.value &&
    !minimized.value.includes('home') &&
    !leaving.value.includes('home'),
)

function updateVisibility() {
  isPageVisible.value = !document.hidden
}

onMounted(() => {
  const art = image.value
  // Оба профиля смонтированы одновременно. Классический остаётся статичным.
  if (!art?.closest('[data-id="home"]')) {
    return
  }
  isWindow.value = true
  isLoaded.value = art.complete && art.naturalWidth > 0
  updateVisibility()
  document.addEventListener('visibilitychange', updateVisibility)
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      isInView.value = Boolean(entries.at(-1)?.isIntersecting)
    })
    observer.observe(art)
  }
})

onUnmounted(() => {
  observer?.disconnect()
  document.removeEventListener('visibilitychange', updateVisibility)
})
</script>

<template>
  <div class="computer">
    <img
      ref="image"
      class="art"
      src="~/assets/console.webp"
      width="900"
      height="900"
      alt="Ретро-компьютер с командной строкой"
      @load="isLoaded = true"
    />
    <button
      v-if="isWindow"
      type="button"
      class="launch"
      :class="{ powered: isPowered }"
      aria-label="Открыть терминал"
      title="Открыть терминал"
      @click="open('terminal')"
    >
      <svg viewBox="0 0 900 900" aria-hidden="true" focusable="false">
        <path class="screen" :d="screenPath" />
        <path class="scan" :d="screenPath" />
        <path class="keys" d="M145 569 555 648 450 800 29 692Z" />
        <!-- Знак приглашения уже есть на экране. Заменяем только подчёркивание. -->
        <g transform="matrix(1 .11 -.06 1 318 268)">
          <rect class="cursor" x="-2" y="-2" width="49" height="16" />
        </g>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.computer {
  position: relative;
  justify-self: center;
  width: min(100%, 296px);
}

.computer .art {
  height: auto;
  max-height: none;
  margin: 0;
}

.launch {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  background: transparent;
  color: var(--mint);
}

.launch:hover {
  filter: none;
  box-shadow: none;
}

.launch svg {
  display: block;
  width: 100%;
  height: 100%;
  fill: currentColor;
  pointer-events: none;
}

.screen {
  opacity: 0.1;
}

.scan,
.keys,
.cursor {
  opacity: 0;
}

.cursor {
  fill: var(--bg);
}

.keys {
  filter: blur(8px);
}

.launch:is(:hover, :focus-visible, :active) .screen {
  opacity: 0.23;
}

.launch:is(:hover, :focus-visible, :active) .keys {
  opacity: 0.16;
}

@media (prefers-reduced-motion: no-preference) {
  /* Скрытые окна и инертная копия в доке не воспроизводят эффекты. */
  .powered:not([inert] *) {
    .screen,
    .keys {
      transition: opacity 160ms ease;
    }

    .screen {
      animation: power-on 480ms ease-out;
    }

    .scan {
      animation: scan 840ms ease-in-out 180ms;
    }

    .cursor {
      animation: blink 900ms ease-in-out 600ms 2;
    }
  }
}

@keyframes power-on {
  from {
    opacity: 0;
  }
  40% {
    opacity: 0.32;
  }
}

@keyframes scan {
  from {
    clip-path: inset(0 0 94% 0) fill-box;
  }
  50% {
    opacity: 0.22;
  }
  to {
    clip-path: inset(94% 0 0 0) fill-box;
  }
}

@keyframes blink {
  50% {
    opacity: 0.85;
  }
}

@container (max-width: 760px) {
  .computer {
    width: min(100%, 240px);
  }
}

@media print {
  .computer {
    display: none;
  }
}
</style>
