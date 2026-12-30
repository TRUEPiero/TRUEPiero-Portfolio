<script setup lang="ts">
defineProps<{ name: string; src: string }>()
</script>

<template>
  <button class="cover" :aria-label="'Посмотреть проект ' + name">
    <span class="frame">
      <span class="bar" aria-hidden="true"><i /><i /><i /></span>
      <img :src="src" alt="" loading="lazy" decoding="async" />
    </span>
  </button>
</template>

<style scoped>
button.cover {
  display: block;
  position: relative;
  width: 100%;
  aspect-ratio: 2 / 1;
  max-height: 260px;
  overflow: hidden;
  padding: 0;
  border-radius: 10px 10px 0 0;
  background:
    linear-gradient(#ffffff15 1px, transparent 1px) center / 20px 20px,
    linear-gradient(90deg, #ffffff15 1px, transparent 1px) center / 20px 20px,
    radial-gradient(ellipse at 75% 100%, var(--project-color), transparent 90%),
    linear-gradient(
      125deg,
      color-mix(in srgb, var(--project-color) 66%, #132024),
      color-mix(in srgb, var(--project-color) 26%, #101214)
    );
}

.cover:hover {
  filter: none;
  box-shadow: none;
}

.cover:focus-visible {
  outline: 3px solid white;
  outline-offset: -5px;
  box-shadow: inset 0 0 0 7px #101214;
}

.frame {
  display: flex;
  flex-direction: column;
  position: absolute;
  inset: 10% 6% 0;
  overflow: hidden;
  border: 1px solid #ffffff50;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  background: #171d20;
  box-shadow: 0 8px 24px #05101566;
  transform-origin: center bottom;
}

.bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 8px;
}

.bar i {
  width: 5px;
  height: 5px;
  background: #859294;
  border-radius: 50%;
}

.bar i:first-child {
  background: var(--project-color);
}

img {
  width: 100%;
  min-height: 0;
  flex: 1;
  object-fit: cover;
  object-position: center top;
}

@media (prefers-reduced-motion: no-preference) {
  .frame {
    transform: scale(var(--preview-scale, 1));
    transition: transform 280ms cubic-bezier(0.2, 0.75, 0.25, 1);
  }
}

@media print {
  button.cover {
    display: none;
  }
}
</style>
