<script setup lang="ts">
import { apps } from '~/data/apps'
import { endpoints } from '~/data/endpoints'
import { profile } from '~/data/profile'
import { services } from '~/devlab/nodes'
import { useLab } from '~/devlab/session'

const { open, message } = useDesktop()
const lab = useLab()

const command = ref('')
const output = ref('PieroOS / shell · help — список команд')
const input = ref<HTMLInputElement>()
const history: string[] = []
const pendingResponses = new Set<() => void>()
let historyCursor = 0
let isInProjects = false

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

function hasKey<T extends object>(source: T, key: string): key is keyof T & string {
  return Object.hasOwn(source, key)
}

async function scrollToInput() {
  await nextTick()
  input.value?.scrollIntoView({ block: 'nearest' })
}

function runCurl(path: string) {
  const key = path.replace(/^\/api\//, '')
  if (!hasKey(endpoints, key)) {
    return '404 Not Found'
  }

  const request = lab.send(key)
  if (!request) {
    return 'Занято · дождись ответа на предыдущий запрос'
  }

  const stop = lab.waitForResponse(request, (response) => {
    pendingResponses.delete(stop)
    output.value += `\n#${request.id} ${response ?? 'Симуляция изменена'}\n`
    void scrollToInput()
  })
  pendingResponses.add(stop)

  const status = lab.paused.value ? 'Пауза · продолжи в DevLab' : 'В пути…'
  return `#${request.id} ${status}`
}

function listServiceStatuses() {
  const lines: string[] = []
  for (const id of Object.keys(services)) {
    if (hasKey(services, id)) {
      const isOnline = lab.state.value.node(id).online
      lines.push(`${id} ${isOnline ? 'ON' : 'OFF'}`)
    }
  }
  return lines.join('\n')
}

function runCommand(line: string): string {
  const [name, argument = '', action] = line.split(/\s+/)
  const files = isInProjects ? projectFiles : homeFiles

  switch (name) {
    case 'help':
      return help
    case 'whoami':
      return profile.name + ' · ' + profile.role
    case 'ls':
      return Object.keys(files).join('   ')
    case 'pwd':
      return isInProjects ? '/home/guest/projects' : '/home/guest'
    case 'cat':
      return Object.hasOwn(files, argument) ? JSON.stringify(files[argument], null, 2) : 'Нет файла'
    case 'cd':
      if (!['projects', '..', '~', '/', ''].includes(argument)) {
        return 'Нет каталога'
      }
      isInProjects = argument === 'projects'
      return isInProjects ? '~/projects' : '~/'
    case 'history':
      return history.join('\n')
    case 'files':
      open('files')
      return '~/portfolio'
    case 'open':
      if (!hasKey(apps, argument)) {
        return 'Нет приложения'
      }
      open(argument)
      return apps[argument].title
    case 'curl':
      return runCurl(argument)
    case 'status':
      return listServiceStatuses()
    case 'service': {
      const isValidAction = action === 'stop' || action === 'start'
      if (!hasKey(services, argument) || !isValidAction) {
        return 'Пример: service redis stop'
      }
      message.value = lab.service(argument, action === 'start')
      return message.value
    }
    default:
      return 'Неизвестная команда · help'
  }
}

function recall(step: number) {
  historyCursor = Math.max(0, Math.min(history.length, historyCursor + step))
  command.value = history[historyCursor] ?? ''
}

async function submit() {
  const line = command.value.trim()
  if (!line) {
    return
  }

  history.push(line)
  historyCursor = history.length
  command.value = ''

  if (line === 'clear') {
    output.value = ''
  } else {
    const result = runCommand(line)
    output.value += `\n$ ${line}\n${result}\n`
  }
  await scrollToInput()
}

onMounted(() => {
  input.value?.focus()
})

onUnmounted(() => {
  for (const stop of pendingResponses) {
    stop()
  }
})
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
