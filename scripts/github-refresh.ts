import { profile } from '../app/data/profile'
import { repositoriesFor, type RepositoryStats } from '../app/data/repositories'

const OWNER = 'TRUEPiero'
const API = 'https://api.github.com'
const TIMEOUT_MS = 8_000
const SNAPSHOT_PATH = 'app/data/github-stats.json'
const REPOSITORIES = profile.projects.flatMap(repositoriesFor)

type Snapshot = Record<string, RepositoryStats>
type Request = (url: string, options: RequestInit) => Promise<Response>

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error('Некорректный счётчик')
  }
  return value
}

function parseLicense(license: unknown): string | null {
  if (license === null) {
    return null
  }
  if (!isObject(license)) {
    throw new Error('Некорректная лицензия')
  }
  const id = license.spdx_id
  if (id === null || id === 'NOASSERTION') {
    return null
  }
  if (typeof id !== 'string' || !/^[\w.+-]+$/.test(id)) {
    throw new Error('Некорректный SPDX')
  }
  return id
}

function parseMetadata(data: unknown, name: string) {
  if (
    !isObject(data) ||
    !isObject(data.owner) ||
    typeof data.owner.login !== 'string' ||
    data.owner.login.toLowerCase() !== OWNER.toLowerCase() ||
    typeof data.name !== 'string' ||
    data.name.toLowerCase() !== name.toLowerCase() ||
    data.private !== false ||
    data.visibility !== 'public'
  ) {
    throw new Error('Ожидался публичный репозиторий проекта')
  }
  return {
    stars: count(data.stargazers_count),
    forks: count(data.forks_count),
    license: parseLicense(data.license),
  }
}

function parseLanguages(data: unknown): Record<string, number> {
  if (!isObject(data)) {
    throw new Error('Некорректный список языков')
  }
  const languages: Record<string, number> = {}
  for (const [language, bytes] of Object.entries(data)) {
    if (!language.trim() || language === '__proto__') {
      throw new Error('Некорректное название языка')
    }
    languages[language] = count(bytes)
  }
  return languages
}

function commitCount(link: string | null): number {
  // При per_page=1 номер последней страницы равен числу коммитов основной ветки.
  if (link === null) {
    return 1
  }
  const last = link.match(/<([^>]+)>;\s*rel="last"/)
  if (!last?.[1]) {
    throw new Error('Нет последней страницы коммитов')
  }
  // Адрес из ответа нужен только для чтения параметров. Запросов по нему нет.
  const url = new URL(last[1])
  const page = url.searchParams.get('page')
  if (
    url.origin !== API ||
    url.searchParams.get('per_page') !== '1' ||
    !page ||
    !/^[1-9]\d*$/.test(page)
  ) {
    throw new Error('Некорректная пагинация коммитов')
  }
  return count(Number(page))
}

async function parseCommits(response: Response) {
  const data: unknown = await response.json()
  if (response.status === 409) {
    if (isObject(data) && data.message === 'Git Repository is empty.') {
      return { commits: 0, lastCommit: null }
    }
    throw new Error('Не удалось получить историю')
  }
  if (!Array.isArray(data) || data.length > 1) {
    throw new Error('Некорректная история')
  }
  if (!data.length) {
    return { commits: 0, lastCommit: null }
  }
  const date: unknown = data[0]?.commit?.committer?.date
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(date)) {
    throw new Error('Нет даты коммита')
  }
  const lastCommit = new Date(date).toISOString()
  if (lastCommit.slice(0, 19) !== date.slice(0, 19)) {
    throw new Error('Некорректная дата коммита')
  }
  return { commits: commitCount(response.headers.get('link')), lastCommit }
}

export async function refreshStats(previous: Snapshot, request: Request, token?: string) {
  const snapshot: Snapshot = {}
  const headers = new Headers({ Accept: 'application/vnd.github+json', 'User-Agent': 'PieroOS' })
  if (token) {
    headers.set('Authorization', 'Bearer ' + token)
  }
  let isLimited = false
  let updated = 0

  async function get(name: string, path: '' | '/languages' | '/commits?per_page=1') {
    if (isLimited) {
      throw new Error('Лимит запросов исчерпан')
    }
    const response = await request(`${API}/repos/${OWNER}/${name}${path}`, {
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    isLimited =
      response.status === 429 ||
      response.headers.get('x-ratelimit-remaining') === '0' ||
      response.headers.has('retry-after')
    const isConflict = response.status === 409 && path === '/commits?per_page=1'
    if (response.status !== 200 && !isConflict) {
      throw new Error('Ошибка GitHub API')
    }
    return response
  }

  for (const { url } of REPOSITORIES) {
    const saved = previous[url]
    if (saved) {
      snapshot[url] = saved
    }
    const name = url.match(/^https:\/\/github\.com\/TRUEPiero\/([\w.-]+)$/)?.[1]
    if (isLimited || !name || name === '.' || name === '..') {
      continue
    }
    try {
      const metadata = await get(name, '')
      const stats = parseMetadata(await metadata.json(), name)
      const languages = await get(name, '/languages')
      const bytes = parseLanguages(await languages.json())
      const history = await parseCommits(await get(name, '/commits?per_page=1'))
      snapshot[url] = {
        collectedAt: new Date().toISOString(),
        ...stats,
        ...history,
        languages: bytes,
      }
      updated++
    } catch {
      // Не смешиваем данные разных сборов и не выводим тело ответа или заголовки.
      continue
    }
  }
  return { snapshot, updated }
}

if (import.meta.main) {
  const previous = await Bun.file(SNAPSHOT_PATH).json()
  const { snapshot, updated } = await refreshStats(previous, fetch, Bun.env.GITHUB_TOKEN)
  if (updated > 0) {
    await Bun.write(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2) + '\n')
  }
  console.log(`GitHub: обновлено ${updated} из ${REPOSITORIES.length} репозиториев`)
}
