<script setup lang="ts">
import { apps, type AppId } from '~/data/apps'
import { profile } from '~/data/profile'
import { endpoints, type Endpoint } from '~/data/endpoints'
import { services, setService, sendRequest, type Service } from '~/utils/simulator'

const { open, simulation, message } = useDesktop()
const command = ref('')
const output = ref('DevOS / shell · help — список команд')
const input = ref<HTMLInputElement>()
const history: string[] = []
let cursor = 0
let inProjects = false
const homeFiles: Record<string, unknown> = {
  'about.json': endpoints.about,
  'skills.json': profile.skills,
  projects: null,
}
const projectFiles = Object.fromEntries(
  profile.projects.map((project, index) => [index + '.json', project]),
)
const help = [
  'ls · pwd · cd projects · cd .. · cat skills.json · files',
  'whoami · history · clear · status',
  'open ' + Object.keys(apps).join(' | '),
  'curl /api/projects | /api/skills | /api/about',
  'service redis stop | start',
].join('\n')

function run(line: string): string {
  const [name, arg = '', action] = line.split(/\s+/)
  const files = inProjects ? projectFiles : homeFiles
  switch (name) {
    case 'help':
      return help
    case 'whoami':
      return profile.name + ' · ' + profile.role
    case 'ls':
      return Object.keys(files).join('   ')
    case 'pwd':
      return inProjects ? '/home/guest/projects' : '/home/guest'
    case 'cat':
      return Object.hasOwn(files, arg) ? JSON.stringify(files[arg], null, 2) : 'Нет файла'
    case 'cd':
      if (!['projects', '..', '~', '/', ''].includes(arg)) return 'Нет каталога'
      inProjects = arg === 'projects'
      return inProjects ? '~/projects' : '~/'
    case 'history':
      return history.join('\n')
    case 'files':
      open('files')
      return '~/portfolio'
    case 'open':
      if (!Object.hasOwn(apps, arg)) return 'Нет приложения'
      open(arg as AppId)
      return apps[arg as AppId].title
    case 'curl': {
      const key = arg.replace(/^\/api\//, '')
      return Object.hasOwn(endpoints, key)
        ? sendRequest(simulation.value, key as Endpoint)
        : '404 Not Found'
    }
    case 'status':
      return (Object.keys(services) as Service[])
        .map((id) => id + (simulation.value.offline.includes(id) ? ' OFF' : ' ON'))
        .join('\n')
    case 'service':
      if (!Object.hasOwn(services, arg) || !['stop', 'start'].includes(action ?? ''))
        return 'Пример: service redis stop'
      message.value = setService(simulation.value, arg as Service, action === 'start')
      return message.value
    default:
      return 'Неизвестная команда · help'
  }
}
function recall(step: number) {
  cursor = Math.max(0, Math.min(history.length, cursor + step))
  command.value = history[cursor] ?? ''
}
async function submit() {
  const line = command.value.trim()
  if (!line) return
  history.push(line)
  cursor = history.length
  command.value = ''
  output.value = line === 'clear' ? '' : output.value + '\n$ ' + line + '\n' + run(line) + '\n'
  await nextTick()
  input.value?.scrollIntoView({ block: 'nearest' })
}
onMounted(() => input.value?.focus())
</script>
<template>
  <div>
    <pre id="history">{{ output }}</pre>
    <form class="row" @submit.prevent="submit">
      <small>guest ~ $</small>
      <input
        id="cmd"
        ref="input"
        v-model="command"
        autocomplete="off"
        aria-label="Команда"
        @keydown.up.prevent="recall(-1)"
        @keydown.down.prevent="recall(1)"
      />
    </form>
  </div>
</template>
