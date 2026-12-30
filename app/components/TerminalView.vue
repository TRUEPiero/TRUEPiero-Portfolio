<script setup lang="ts">
import { apps } from '~/data/apps'
import { endpoints } from '~/data/endpoints'
import { profile } from '~/data/profile'

const { open } = useDesktop()

const command = ref('')
const output = ref('PieroOS / shell · help — список команд')
const input = ref<HTMLInputElement>()
const history: string[] = []
let historyCursor = 0
let isInProjects = false

const homeFiles: Record<string, unknown> = {
  'about.json': endpoints.about,
  'skills.json': endpoints.skills,
  projects: null,
}
const projectFiles = Object.fromEntries(
  endpoints.projects.map((project, index) => [index + '.json', project]),
)
const help = [
  'ls · pwd · cd projects · cd .. · cat skills.json · files',
  'whoami · history · clear',
  'open ' + Object.keys(apps).join(' | '),
  'curl /api/projects | /api/skills | /api/about',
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

  return '200 OK\n' + JSON.stringify(endpoints[key], null, 2)
}

function runCommand(line: string): string {
  const [name, argument = ''] = line.split(/\s+/)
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
