<script setup lang="ts">
import { apps, type AppId } from '~/data/apps'
import { advanceSecond, calculateMetrics } from '~/utils/simulator'
import { drawLandscape } from '~/utils/landscape'
import ProfileIntro from '~/components/ProfileIntro.vue'
import ProjectList from '~/components/ProjectList.vue'
import DevLab from '~/components/DevLab.vue'
import TerminalView from '~/components/TerminalView.vue'
import SystemMonitor from '~/components/SystemMonitor.vue'
import ResumeView from '~/components/ResumeView.vue'
import FileViewer from '~/components/FileViewer.vue'
import DesktopSettings from '~/components/DesktopSettings.vue'

const views = {
  home: ProfileIntro,
  projects: ProjectList,
  lab: DevLab,
  terminal: TerminalView,
  monitor: SystemMonitor,
  resume: ResumeView,
  files: FileViewer,
  settings: DesktopSettings,
}
const shortcuts: AppId[] = ['projects', 'lab', 'terminal', 'resume']
const { windows, classic, light, blue, simulation, message, open } = useDesktop()
const rate = computed(() => calculateMetrics(simulation.value).rate)
const clock = ref('')
const wallpaper = ref<HTMLCanvasElement>()
const dialog = ref<HTMLDialogElement>()
const query = ref('')
const matches = computed(() =>
  (Object.keys(apps) as AppId[]).filter((id) =>
    (id + ' ' + apps[id].title).toLowerCase().includes(query.value.toLowerCase()),
  ),
)
useHead(() => ({ bodyAttrs: { class: { light: light.value, blue: blue.value } } }))

function search() {
  query.value = ''
  dialog.value?.showModal()
}
function choose(id?: AppId) {
  if (!id) return
  dialog.value?.close()
  open(id)
}
function shortcut(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.code === 'KeyK') {
    event.preventDefault()
    search()
  }
}
function draw() {
  drawLandscape(wallpaper.value!)
}
function updateClock() {
  clock.value = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
}
let timer: ReturnType<typeof setInterval>
let toastTimer: ReturnType<typeof setTimeout>
watch(message, (text) => {
  clearTimeout(toastTimer)
  if (text) toastTimer = setTimeout(() => (message.value = ''), 3200)
})
onMounted(() => {
  light.value = localStorage.light === '1'
  blue.value = localStorage.blue === '1'
  classic.value = location.hash === '#classic' || (!location.hash && localStorage.view === 'cv')
  if (location.hash === '#lab') open('lab')
  watch(classic, (value) => (localStorage.view = value ? 'cv' : 'os'))
  watch(light, (value) => (localStorage.light = value ? '1' : '0'))
  watch(blue, (value) => (localStorage.blue = value ? '1' : '0'))
  draw()
  updateClock()
  timer = setInterval(() => {
    advanceSecond(simulation.value)
    updateClock()
  }, 1000)
  window.addEventListener('resize', draw)
  window.addEventListener('keydown', shortcut)
})
onUnmounted(() => {
  clearInterval(timer)
  clearTimeout(toastTimer)
  window.removeEventListener('resize', draw)
  window.removeEventListener('keydown', shortcut)
})
</script>
<template>
  <div>
    <canvas ref="wallpaper" aria-hidden="true" />
    <header>
      <button @click="open('home')"><b>◈ PieroOS</b></button>
      <button id="mode" @click="classic = !classic">
        {{ classic ? 'Рабочий стол' : 'Классический вид' }}
      </button>
      <button @click="search">Поиск <kbd>Ctrl K</kbd></button>
      <span class="space" />
      <button id="pulse" @click="open('monitor')">● Lab {{ rate }} req/s</button
      ><time>{{ clock }}</time>
    </header>
    <main id="desk" v-show="!classic">
      <aside><AppIcon v-for="id in shortcuts" :key="id" :id="id" label /></aside>
      <div id="windows">
        <template v-for="(view, id) in views" :key="id">
          <AppWindow v-if="windows.includes(id)" :id="id"><component :is="view" /></AppWindow>
        </template>
      </div>
      <nav><AppIcon v-for="(_, id) in apps" :key="id" :id="id" /></nav>
    </main>
    <ResumeView v-show="classic" id="classic" classic />
    <dialog ref="dialog">
      <input
        v-model="query"
        autofocus
        aria-label="Поиск"
        placeholder="Найти приложение…"
        @keydown.enter="choose(matches[0])"
      />
      <button v-for="id in matches" :key="id" @click="choose(id)">{{ apps[id].title }}</button>
    </dialog>
    <div v-if="message" id="toast" role="status">{{ message }}</div>
  </div>
</template>
