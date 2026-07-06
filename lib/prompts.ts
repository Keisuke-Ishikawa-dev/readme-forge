import type { RepoData } from './github'

const FREE_SECTIONS = [
  'Title + Badges',
  'TL;DR (one-paragraph summary)',
  'Features',
  'Installation',
  'Quick Start',
  'Configuration',
  'API / Usage',
  'Contributing',
  'License',
]

const PREMIUM_EXTRA_SECTIONS = ['Roadmap', 'FAQ']

export function buildSystemPrompt(): string {
  return `You are a senior open-source maintainer writing a README.md file.
Write in English. Be direct and confident — no filler phrases like "In this project we..." or "This is a...".
Style reference: FastAPI, aiogram, sindresorhus projects on GitHub.
Output raw Markdown only — no triple-backtick wrapper around the entire document.
Start directly with the # Title line.`
}

export function buildUserPrompt(repoData: RepoData, mode: 'free' | 'premium'): string {
  const { metadata, structure, manifests, entryPoints, existingReadme } = repoData

  const sections =
    mode === 'premium'
      ? [...FREE_SECTIONS.slice(0, 7), ...PREMIUM_EXTRA_SECTIONS, ...FREE_SECTIONS.slice(7)]
      : FREE_SECTIONS

  const lines: string[] = [
    `Repository: ${metadata.fullName}`,
    `Description: ${metadata.description ?? '(none)'}`,
    `Primary language: ${metadata.language ?? 'unknown'}`,
    `Stars: ${metadata.stars} | Forks: ${metadata.forks}`,
    `Topics: ${metadata.topics.length > 0 ? metadata.topics.join(', ') : '(none)'}`,
    `License: ${metadata.license ?? 'not specified'}`,
    `Default branch: ${metadata.defaultBranch}`,
    '',
    '=== TOP-LEVEL STRUCTURE ===',
    structure.join('\n'),
  ]

  if (Object.keys(manifests).length > 0) {
    lines.push('', '=== MANIFEST FILES ===')
    for (const [name, content] of Object.entries(manifests)) {
      lines.push(`\n--- ${name} ---\n${content}`)
    }
  }

  if (Object.keys(entryPoints).length > 0) {
    lines.push('', '=== ENTRY POINT FILES ===')
    for (const [name, content] of Object.entries(entryPoints)) {
      lines.push(`\n--- ${name} ---\n${content}`)
    }
  }

  if (existingReadme) {
    lines.push(
      '',
      '=== EXISTING README (reference only — improve substantially) ===',
      existingReadme
    )
  }

  lines.push(
    '',
    'Generate a complete README.md with these sections in this order:',
    sections.map((s, i) => `${i + 1}. ${s}`).join('\n'),
    '',
    'Badge guidelines for the Title section:',
    '- Use shields.io badges (static or dynamic where the data is available)',
    '- Include: build/CI placeholder, package version if applicable, license, GitHub stars',
    '- Link badges to relevant URLs when possible',
    '',
    'Output raw Markdown only. Start with the # Title.'
  )

  return lines.join('\n')
}
