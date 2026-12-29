<script setup lang="ts">
import DevLab from '~/devlab/DevLab.vue'
import { useLab } from '~/devlab/session'

const lab = useLab()
const { open } = useDesktop()
</script>

<template>
  <DevLab :lab="lab" @monitor="open('monitor')" />
</template>
