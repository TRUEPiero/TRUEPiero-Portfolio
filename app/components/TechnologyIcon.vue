<script setup lang="ts">
defineProps<{ name: string }>()
</script>

<template>
  <svg
    class="technology-icon"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <g v-if="name === 'Nuxt'">
      <path d="M6 13H1L6.5 3l2.4 4.4" />
      <path class="accent" d="M6 13 10.5 5 15 13Z" />
    </g>
    <g v-else-if="name === 'Bun'">
      <path d="M8 1.5C6 4 1 4 1 9c0 3.5 3.5 5 7 5s7-1.5 7-5c0-4-4-5-7-7.5Z" />
      <path d="M5 8v.7m6-.7v.7M7 10q1 1.5 2 0" />
      <path class="accent" d="M8 2 6.5 5" />
    </g>
    <g v-else-if="name === 'Elysia'">
      <path d="M13 2H8a3 3 0 0 0 0 6h2M10 8H7a3 3 0 0 0 0 6h5" />
      <path class="accent" d="M10 8q0-4 5-4-1 4-5 4Z" />
    </g>
    <g v-else-if="name === 'PostgreSQL'">
      <path d="M5 10 3 11Q-2 2 5 3q3-2 6 0 7-1 2 8l-2-1" />
      <path d="M5 6q0 3 2 4v2a2 2 0 0 0 4 0V6M7 6.5h.2" />
      <path class="accent" d="M7 10q-1 3-4 3" />
    </g>
    <g v-else-if="name === 'PHP'" stroke-width="1.1">
      <ellipse cx="8" cy="8" rx="7.4" ry="5.4" />
      <path d="m3 11 1-5h1a1.5 1.5 0 0 1 0 3H3.5M7 9l1-5m-.5 2H9q1 0 .4 3" />
      <path d="m10.5 11 1-5h1a1.5 1.5 0 0 1 0 3H11" />
    </g>
    <g v-else-if="name === '1С-Битрикс'">
      <circle cx="8" cy="8" r="6.8" />
      <path d="m4 6 2-1.5V11" />
      <path class="accent" d="M12 5a3.3 3.3 0 1 0 0 6" />
    </g>
    <g v-else-if="name === 'TypeScript' || name === 'JavaScript'">
      <rect x="1" y="1" width="14" height="14" rx="2" />
      <path v-if="name === 'TypeScript'" class="accent" d="M3 6h5M5.5 6v6" />
      <path v-else class="accent" d="M7 6v4a2 2 0 0 1-4 0" />
      <path d="M12.5 6.5C10 5 8 8 11 9s1 4-1.5 2.5" />
    </g>
    <g v-else-if="name === 'Vue'" stroke="none">
      <path class="accent" fill="currentColor" d="M0 2h3.5L8 10l4.5-8H16L8 15Z" />
      <path fill="currentColor" d="M4.5 2H7l1 2 1-2h2.5L8 8Z" />
    </g>
    <g v-else-if="name === 'WXT'">
      <path d="m1 4 3.5 9L8 5l3.5 8L15 4" stroke-width="2" />
      <path class="accent" d="m5 3 3 2 3-2" />
    </g>
    <g v-else-if="name === 'CodeMirror'">
      <path d="M5 4 1.5 8 5 12m6-8 3.5 4-3.5 4" />
      <path class="accent" d="M8 2v12M6.5 2h3m-3 12h3" />
    </g>
    <g v-else-if="name === 'PostCSS'">
      <circle cx="8" cy="8" r="6.8" />
      <path class="accent" d="M8 3.5 3 12h10ZM5 9h6" />
    </g>
    <g v-else-if="name === 'Chrome MV3'">
      <circle cx="8" cy="8" r="6.8" />
      <circle class="accent" cx="8" cy="8" r="3" />
      <path d="M8 5h6M5.4 9.5 2.3 4m8.3 5.5-3 5.2" />
    </g>
    <g v-else-if="name === 'Canvas'">
      <path d="M8 1v2M2 3h12v8H2Zm4 8-2 4m6-4 2 4" />
      <path class="accent" d="M4 9q1-5 4-2t4-2" />
    </g>
    <path v-else d="M5 4 1 8l4 4m6-8 4 4-4 4M9 2 7 14" />
  </svg>
</template>

<style scoped>
.technology-icon {
  flex: none;
  vertical-align: middle;
  color: var(--text);
}

.accent {
  color: var(--mint);
}
</style>
