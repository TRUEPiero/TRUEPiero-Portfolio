<script setup lang="ts">
import DesktopDock from '~/components/DesktopDock.vue'
import AppWindow from '~/components/AppWindow.vue'
import WindowPlacement from '~/components/WindowPlacement.vue'
import ClassicView from '~/components/ClassicView.vue'
import DesktopSettings from '~/components/DesktopSettings.vue'
import DesktopShortcuts from '~/components/DesktopShortcuts.vue'
import FileViewer from '~/components/FileViewer.vue'
import LabWindow from '~/components/LabWindow.vue'
import MobileSwitcher from '~/components/MobileSwitcher.vue'
import ProfileIntro from '~/components/ProfileIntro.vue'
import ProjectList from '~/components/ProjectList.vue'
import SystemMonitor from '~/components/SystemMonitor.vue'
import TerminalView from '~/components/TerminalView.vue'
import { useMobileViewport } from '~/composables/useMobileViewport'
import { usePlacement } from '~/composables/usePlacement'
import { apps } from '~/data/apps'
import { createLab, labKey } from '~/devlab/session'
import { mobileQuery } from '~/utils/mobile-layout'
import { reducedMotion, startMotion, stopAllMotion } from '~/utils/window-motion'
import { readSetting, writeSetting } from '~/utils/window-settings'

import type { Component } from 'vue'
import type { AppId } from '~/data/apps'

const TOAST_DURATION_MS = 3200
const CLOCK_INTERVAL_MS = 1000
const LAB_CONSUMERS: AppId[] = ['lab', 'monitor', 'terminal']
const views = {
  home: ProfileIntro,
  projects: ProjectList,
  lab: LabWindow,
  terminal: TerminalView,
  monitor: SystemMonitor,
  files: FileViewer,
  settings: DesktopSettings,
} satisfies Record<AppId, Component>

const {
  windows,
  launches,
  minimized,
  leaving,
  active,
  classic,
  light,
  blue,
  message,
  open,
  focusActive,
} = useDesktop()
const wallpaper = useWallpaper(classic)
const isNarrow = ref(false)
const viewport = useMobileViewport(isNarrow)
const { offer } = usePlacement()
const choosing = computed(() => !isNarrow.value && !classic.value && Boolean(offer.value))
const clock = ref('')
const switcher = ref<InstanceType<typeof MobileSwitcher>>()
const dialog = ref<HTMLDialogElement>()
const query = ref('')

let mobileLayout: MediaQueryList
let motionPreference: MediaQueryList
let clockTimer: ReturnType<typeof setInterval>
let toastTimer: ReturnType<typeof setTimeout>

const isLabVisible = computed(() => {
  if (classic.value) {
    return false
  }
  if (isNarrow.value) {
    return !!active.value && LAB_CONSUMERS.includes(active.value)
  }
  return LAB_CONSUMERS.some((id) => windows.value.includes(id) && !minimized.value.includes(id))
})

const lab = createLab(isLabVisible)
provide(labKey, lab)
const rate = computed(() => lab.state.value.metrics.rate)

const matches = computed(() => {
  const searchTerm = query.value.toLowerCase()
  const ids = Object.keys(apps) as AppId[]
  return ids.filter((id) => `${id} ${apps[id].title}`.toLowerCase().includes(searchTerm))
})

useHead(() => ({ bodyAttrs: { class: { light: light.value, blue: blue.value } } }))

function updateLayout() {
  isNarrow.value = mobileLayout.matches
  const focused = document.activeElement?.closest<HTMLElement>('#windows > section')
  const hasBackgroundFocus = focused && focused.dataset.id !== active.value
  if (isNarrow.value && active.value && hasBackgroundFocus) {
    void focusActive(active.value)
  }
}

function openSearch() {
  if (dialog.value?.open) {
    return
  }
  // showModal запоминает текущий элемент для возврата фокуса.
  switcher.value?.dismiss()
  query.value = ''
  dialog.value?.showModal()
}

function choose(id?: AppId) {
  if (!id) {
    return
  }
  dialog.value?.close()
  open(id)
}

function handleShortcut(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.code === 'KeyK') {
    event.preventDefault()
    openSearch()
  }
}

function updateClock() {
  clock.value = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
}

function restorePreferences() {
  light.value = readSetting('light') === '1'
  blue.value = readSetting('blue') === '1'
  const { hash } = location
  classic.value = hash === '#classic' || (!hash && readSetting('view') === 'cv')
  if (hash === '#lab') {
    open('lab')
  }
}

watch(message, (text) => {
  clearTimeout(toastTimer)
  if (text) {
    toastTimer = setTimeout(() => {
      message.value = ''
    }, TOAST_DURATION_MS)
  }
})

onMounted(() => {
  motionPreference = window.matchMedia(reducedMotion)
  motionPreference.addEventListener('change', stopAllMotion)
  window.addEventListener('resize', stopAllMotion)
  watch(classic, stopAllMotion)
  mobileLayout = window.matchMedia(mobileQuery)
  updateLayout()
  mobileLayout.addEventListener('change', updateLayout)

  // Прямые ссылки меняют стартовый экран, но не сохранённый режим просмотра.
  restorePreferences()
  if (!classic.value && active.value === 'home') {
    startMotion('home', 'open')
  }
  watch(classic, (value) => writeSetting('view', value ? 'cv' : 'os'))
  watch(light, (value) => writeSetting('light', value ? '1' : '0'))
  watch(blue, (value) => writeSetting('blue', value ? '1' : '0'))

  updateClock()
  clockTimer = setInterval(updateClock, CLOCK_INTERVAL_MS)
  window.addEventListener('keydown', handleShortcut)
})

onUnmounted(() => {
  stopAllMotion()
  motionPreference.removeEventListener('change', stopAllMotion)
  window.removeEventListener('resize', stopAllMotion)
  mobileLayout.removeEventListener('change', updateLayout)
  clearInterval(clockTimer)
  clearTimeout(toastTimer)
  window.removeEventListener('keydown', handleShortcut)
})
</script>

<template>
  <div :style="viewport">
    <canvas ref="wallpaper" aria-hidden="true" />
    <header>
      <button class="brand" @click="open('home')">
        <svg viewBox="0 0 28 26" aria-hidden="true">
          <path d="M1 7 7 1h14l6 6v7l-6 6H11l5-6h5V7H10l5 4-6 6v5l-6 4V12l5-5Z" />
        </svg>
        <b>PieroOS</b>
      </button>
      <button id="mode" @click="classic = !classic">
        {{ classic ? 'Рабочий стол' : 'Классический вид' }}
      </button>
      <button class="search-trigger" @click="openSearch">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        Поиск <kbd>Ctrl K</kbd>
      </button>
      <span class="space" />
      <button id="pulse" @click="open('monitor')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 21v-4h3v4zm5 0v-8h3v8zm5 0V8h3v13zm5 0V3h3v18z" />
        </svg>
        Lab {{ rate }} req/s
      </button>
      <time>{{ clock }}</time>
    </header>
    <main v-show="!classic" id="desk" :class="{ choosing }">
      <DesktopShortcuts :inert="choosing" />
      <div id="windows">
        <template v-for="(view, id) in views" :key="id + (launches[id] ?? 0)">
          <AppWindow
            v-if="windows.includes(id) || leaving.includes(id)"
            :id="id"
            :narrow="isNarrow"
            :inert="leaving.includes(id) || ((isNarrow || choosing) && active !== id)"
          >
            <component :is="view" />
          </AppWindow>
        </template>
        <WindowPlacement v-if="!classic && !isNarrow" />
      </div>
      <MobileSwitcher v-if="isNarrow && !classic" ref="switcher" />
      <DesktopDock :disabled="isNarrow || classic || choosing" />
    </main>
    <ClassicView v-show="classic" id="classic" />
    <dialog ref="dialog" aria-label="Поиск приложений">
      <div class="search-bar">
        <input
          v-model="query"
          autofocus
          aria-label="Поиск"
          placeholder="Найти приложение…"
          @keydown.enter.prevent="choose(matches[0])"
        />
        <button aria-label="Закрыть поиск" title="Закрыть поиск" @click="dialog?.close()">×</button>
      </div>
      <p v-if="!matches.length" role="status">Ничего не найдено</p>
      <button v-for="id in matches" :key="id" @click="choose(id)">{{ apps[id].title }}</button>
    </dialog>
    <div v-if="message" id="toast" role="status">{{ message }}</div>
  </div>
</template>
