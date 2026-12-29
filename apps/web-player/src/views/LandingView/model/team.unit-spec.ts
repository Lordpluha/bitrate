import { describe, expect, it } from 'vitest'
import type { LandingCopy } from './copy'
import { GITHUB_REPO_URL } from './links'
import { teamMembers } from './team'

/* Echoes the key and its values, so a test can see which copy and placeholders a bubble uses. */
const copy: LandingCopy = (key, values) =>
  values ? `${key}|${JSON.stringify(values)}` : key

const STACK = [
  ['Next.js', 'apps/web-player'],
  ['TanStack Start', 'apps/web-artists'],
  ['NestJS', 'apps/api'],
  ['Prisma', 'apps/api'],
  ['PostgreSQL', 'apps/api'],
  ['Redis', 'apps/api'],
  ['Svelte 5', 'packages/player'],
  ['Angular', 'apps/admin'],
  ['Tauri 2', 'apps/desktop'],
  ['Expo', 'apps/mobile'],
  ['Tailwind v4', 'packages/ui-react'],
  ['Turborepo', 'turbo.json'],
  ['BullMQ', 'apps/api'],
  ['SeaweedFS', 'infra'],
  ['GSAP', 'apps/web-player/src/views/LandingView'],
  ['Three.js', 'apps/web-player/src/views/LandingView'],
  ['Storybook', 'packages/ui-react'],
  ['Docusaurus', 'apps/docs'],
  ['Biome', 'biome.json'],
  ['Vitest', 'apps/web-player/tests'],
] as const

describe('teamMembers', () => {
  const members = teamMembers({ copy })
  const people = members.filter((m) => m.kind === 'person')
  const tech = members.filter((m) => m.kind === 'tech')

  it('lists the three people first, then the whole stack', () => {
    expect(members.map((m) => m.kind)).toEqual([
      'person',
      'person',
      'person',
      ...STACK.map(() => 'tech'),
    ])
    expect(people.map((p) => p.label)).toEqual(['VT', 'AK', 'LA'])
  })

  it('links every person to their GitHub profile and the repository', () => {
    expect(people.map((p) => p.links)).toEqual([
      [
        { text: 'team.github', href: 'https://github.com/Lordpluha' },
        { text: 'team.repository', href: GITHUB_REPO_URL },
      ],
      [
        { text: 'team.github', href: 'https://github.com/andreo-kalashnello' },
        { text: 'team.repository', href: GITHUB_REPO_URL },
      ],
      [
        { text: 'team.github', href: 'https://github.com/lavanios' },
        { text: 'team.repository', href: GITHUB_REPO_URL },
      ],
    ])
  })

  it('gives every person a name, role line, bio and a larger bubble', () => {
    for (const person of people) {
      expect(person.name).not.toBe('')
      expect(person.meta).toContain('team.role_')
      expect(person.bio).toContain('team.bio_')
      expect(person.r).toBeGreaterThan(45)
    }
  })

  it('names each stack bubble and opens it where it lives in the repository', () => {
    expect(tech.map((t) => [t.name, t.label])).toEqual(
      STACK.map(([label]) => [label, label]),
    )
    expect(tech.map((t) => t.bio)).toEqual(
      STACK.map(([, path]) => `team.lives_in|${JSON.stringify({ path })}`),
    )
    expect(tech.map((t) => t.links)).toEqual(
      STACK.map(([, path]) => [
        {
          text: 'team.open_in_repo',
          href: `${GITHUB_REPO_URL}/tree/develop/${path}`,
        },
      ]),
    )
    for (const t of tech) {
      expect(t.meta).toMatch(/^team\.tech_/)
      expect(t.bg).toMatch(/^var\(--color-[a-z]+-\d+\)$/)
    }
  })

  it('cycles stack bubble sizes through four steps', () => {
    expect(tech.slice(0, 6).map((t) => t.r)).toEqual([33, 37, 41, 45, 33, 37])
  })
})
