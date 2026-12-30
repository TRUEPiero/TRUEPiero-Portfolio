import { expect, test } from 'bun:test'

import { profile } from '../app/data/profile'
import { repositoriesFor, type RepositoryStats } from '../app/data/repositories'
import { refreshStats } from '../scripts/github-refresh'

const FRONTEND = 'https://github.com/TRUEPiero/holder-frontend'
const BACKEND = 'https://github.com/TRUEPiero/holder-backend'
const API = 'https://api.github.com/repos/TRUEPiero/holder-frontend'
const METADATA = {
  owner: { login: 'TRUEPiero' },
  name: 'holder-frontend',
  private: false,
  visibility: 'public',
  stargazers_count: 7,
  forks_count: 2,
  license: { spdx_id: 'MIT' },
}
const COMMITS = [
  {
    commit: {
      author: { date: '2024-01-01T10:00:00Z' },
      committer: { date: '2025-03-01T12:00:00Z' },
    },
  },
]
const PREVIOUS: RepositoryStats = {
  collectedAt: '2024-07-01T00:00:00.000Z',
  lastCommit: '2024-06-01T00:00:00.000Z',
  stars: 4,
  forks: 1,
  commits: 8,
  license: null,
  languages: { Vue: 123 },
}

function responses(...queue: Response[]) {
  return async () => queue.shift() ?? new Response(null, { status: 404 })
}

test('Семь проектов сохраняют восемь ссылок и исходные подписи', () => {
  const links = profile.projects.flatMap(repositoriesFor)
  expect(new Set(links.map((link) => link.url)).size).toBe(8)
  expect(links).toContainEqual({ label: 'Фронтенд', url: FRONTEND })
  expect(links).toContainEqual({ label: 'Бэкенд', url: BACKEND })
  expect(links).toContainEqual({
    label: 'Исходный код',
    url: 'https://github.com/TRUEPiero/truepiero.github.io',
  })
})

test('Сбор использует дату коммитера и номер последней страницы без перехода по Link', async () => {
  const calls: { url: string; options: RequestInit }[] = []
  const link = [
    '<https://api.github.com/repositories/123/commits?per_page=1&page=2>; rel="next"',
    '<https://api.github.com/repositories/123/commits?page=42&per_page=1>; rel="last"',
  ].join(', ')
  const reply = responses(
    Response.json(METADATA),
    Response.json({ Vue: 100, TypeScript: 25 }),
    Response.json(COMMITS, { headers: { link, 'x-ratelimit-remaining': '0' } }),
  )
  const { snapshot, updated } = await refreshStats(
    { [BACKEND]: PREVIOUS },
    async (url, options) => {
      calls.push({ url, options })
      return reply()
    },
    'test-token',
  )
  expect(calls.map(({ url }) => url)).toEqual([
    API,
    API + '/languages',
    API + '/commits?per_page=1',
  ])
  for (const { options } of calls) {
    expect(options.redirect).toBe('error')
    expect(options.signal).toBeInstanceOf(AbortSignal)
    expect(new Headers(options.headers).get('authorization')).toBe('Bearer test-token')
  }
  expect(updated).toBe(1)
  expect(snapshot[BACKEND]).toEqual(PREVIOUS)
  expect(snapshot[FRONTEND]).toEqual({
    collectedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
    lastCommit: '2025-03-01T12:00:00.000Z',
    stars: 7,
    forks: 2,
    commits: 42,
    license: 'MIT',
    languages: { Vue: 100, TypeScript: 25 },
  })
})

test('Ошибка одного проекта сохраняет его дату и не мешает обновить другой', async () => {
  const { snapshot, updated } = await refreshStats(
    { [FRONTEND]: PREVIOUS },
    responses(
      Response.json(METADATA),
      Response.json({ Vue: -1 }),
      Response.json({ ...METADATA, name: 'holder-backend', license: null }),
      Response.json({}),
      Response.json(COMMITS),
    ),
  )
  expect(snapshot[FRONTEND]).toEqual(PREVIOUS)
  expect(snapshot[BACKEND]).toMatchObject({ commits: 1, license: null })
  expect(updated).toBe(1)
})

test('При ограничении запросов сбор останавливается и сохраняет старый снимок', async () => {
  let requests = 0
  const previous = { [FRONTEND]: PREVIOUS, [BACKEND]: PREVIOUS }
  const result = await refreshStats(previous, async () => {
    requests++
    return new Response(null, { status: 429 })
  })
  expect(requests).toBe(1)
  expect(result).toEqual({ snapshot: previous, updated: 0 })
})

test('Без сети и снимка статистика отсутствует', async () => {
  const { snapshot } = await refreshStats({}, async () => {
    throw new Error('Нет сети')
  })
  expect(snapshot).toEqual({})
})

test('Ошибки истории не заменяют сохранённые числа и дату сбора', async () => {
  const invalidHistory = [
    Response.json({ message: 'Conflict' }, { status: 409 }),
    Response.json([{ commit: { committer: { date: '2025-02-30T00:00:00Z' } } }]),
    Response.json(COMMITS, { headers: { link: '<https://example.org/?page=99>; rel="last"' } }),
  ]
  for (const history of invalidHistory) {
    const previous = { [FRONTEND]: PREVIOUS }
    const request = responses(Response.json(METADATA), Response.json({}), history)
    const result = await refreshStats(previous, request)
    expect(result).toEqual({ snapshot: previous, updated: 0 })
  }
})

test('Пустой репозиторий отличается от ошибки обновления', async () => {
  const { snapshot } = await refreshStats(
    {},
    responses(
      Response.json({ ...METADATA, license: { spdx_id: 'NOASSERTION' } }),
      Response.json({}),
      Response.json({ message: 'Git Repository is empty.' }, { status: 409 }),
    ),
  )
  expect(snapshot[FRONTEND]).toMatchObject({
    commits: 0,
    lastCommit: null,
    languages: {},
    license: null,
  })
})

test('Чужие, закрытые и некорректные данные не попадают в снимок', async () => {
  for (const change of [{ owner: { login: 'other' } }, { private: true }, { forks_count: -1 }]) {
    const calls: string[] = []
    const { snapshot } = await refreshStats({}, async (url) => {
      calls.push(url)
      return Response.json({ ...METADATA, ...change })
    })
    expect(calls).toHaveLength(8)
    expect(snapshot).toEqual({})
  }
})
