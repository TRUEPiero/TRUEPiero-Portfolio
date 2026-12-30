<template>
  <div class="computer">
    <img
      class="art"
      src="~/assets/console.webp"
      width="900"
      height="900"
      alt="Ретро-компьютер с командной строкой"
    />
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

/* Область экрана в исходной квадратной иллюстрации. */
.computer::after {
  content: '';
  position: absolute;
  inset: 12% 38% 55% 25%;
  pointer-events: none;
  background: radial-gradient(ellipse, var(--mint), transparent 70%);
  opacity: 0.1;
}

@media (prefers-reduced-motion: no-preference) {
  .computer::after {
    animation: screen-light 5s ease-in-out infinite alternate;
  }
}

@keyframes screen-light {
  from {
    opacity: 0.04;
  }
  to {
    opacity: 0.18;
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
