import { profile } from './profile'

export const endpoints = {
  about: { name: profile.name, bio: profile.bio },
  projects: profile.projects,
  skills: profile.skills,
}
export type Endpoint = keyof typeof endpoints
