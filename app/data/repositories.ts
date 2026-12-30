import type { profile } from './profile'

export interface RepositoryStats {
  collectedAt: string
  lastCommit: string | null
  stars: number
  forks: number
  commits: number
  license: string | null
  languages: Record<string, number>
}

export function repositoriesFor(
  project: (typeof profile.projects)[number],
): { label: string; url: string }[] {
  if ('repositories' in project) {
    return [...project.repositories]
  }
  const url = 'app' in project ? 'https://github.com/TRUEPiero/truepiero.github.io' : project.url
  return [{ label: 'Исходный код', url }]
}
