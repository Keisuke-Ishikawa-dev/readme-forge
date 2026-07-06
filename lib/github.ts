import { Octokit } from '@octokit/rest'

// Lazy to pick up GITHUB_TOKEN from env at request time, not module load time
function getOctokit(): Octokit {
  return new Octokit({ auth: process.env.GITHUB_TOKEN || undefined })
}

const MANIFEST_FILES = [
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'setup.py',
  'Cargo.toml',
  'go.mod',
  'composer.json',
  'Gemfile',
  'build.gradle',
  'pom.xml',
  'Makefile',
  'CMakeLists.txt',
]

// Tried sequentially, stop after 3 found
const ENTRY_POINT_CANDIDATES = [
  'main.py',
  'app.py',
  'index.py',
  '__main__.py',
  'index.ts',
  'index.js',
  'main.ts',
  'main.js',
  'src/index.ts',
  'src/index.js',
  'src/main.ts',
  'src/main.js',
  'main.rs',
  'src/main.rs',
  'main.go',
  'cmd/main.go',
]

export interface RepoData {
  owner: string
  repo: string
  metadata: {
    fullName: string
    description: string | null
    language: string | null
    stars: number
    forks: number
    topics: string[]
    license: string | null
    defaultBranch: string
  }
  structure: string[]
  manifests: Record<string, string>
  entryPoints: Record<string, string>
  existingReadme: string | null
}

export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  try {
    const parsed = new URL(url)
    if (parsed.hostname !== 'github.com') return null
    const parts = parsed.pathname.split('/').filter(Boolean)
    if (parts.length < 2) return null
    // Strip .git suffix if present
    return { owner: parts[0], repo: parts[1].replace(/\.git$/, '') }
  } catch {
    return null
  }
}

function decodeBase64(content: string): string {
  return Buffer.from(content.replace(/\s/g, ''), 'base64').toString('utf-8')
}

function trimContent(content: string, maxChars = 4000): string {
  if (content.length <= maxChars) return content
  return content.slice(0, maxChars) + '\n... [truncated]'
}

async function fetchFileContent(
  owner: string,
  repo: string,
  path: string
): Promise<string | null> {
  try {
    const res = await getOctokit().repos.getContent({ owner, repo, path })
    const data = res.data
    if (Array.isArray(data) || data.type !== 'file' || !data.content) return null
    return decodeBase64(data.content)
  } catch {
    return null
  }
}

export async function fetchRepoData(owner: string, repo: string): Promise<RepoData> {
  // repo.get throws 404 for private/missing repos — let it propagate
  const octokit = getOctokit()
  const { data: repoInfo } = await octokit.repos.get({ owner, repo })

  const { data: rootContents } = await octokit.repos.getContent({ owner, repo, path: '' })

  const structure: string[] = Array.isArray(rootContents)
    ? rootContents.map((item) => (item.type === 'dir' ? `${item.name}/` : item.name))
    : []

  // Fetch only manifests that actually exist in root
  const presentManifests = MANIFEST_FILES.filter((name) => structure.includes(name))
  const manifestEntries = await Promise.all(
    presentManifests.map(async (name) => {
      const content = await fetchFileContent(owner, repo, name)
      return content ? ([name, trimContent(content)] as const) : null
    })
  )
  const manifests: Record<string, string> = Object.fromEntries(
    manifestEntries.filter((e): e is [string, string] => e !== null)
  )

  // Try entry points sequentially, stop at 3
  const entryPoints: Record<string, string> = {}
  for (const path of ENTRY_POINT_CANDIDATES) {
    if (Object.keys(entryPoints).length >= 3) break
    const content = await fetchFileContent(owner, repo, path)
    if (content) entryPoints[path] = trimContent(content)
  }

  // Existing README
  const readmeFile = structure.find((name) => /^readme(\.(md|rst|txt))?$/i.test(name))
  const existingReadme = readmeFile
    ? await fetchFileContent(owner, repo, readmeFile).then((c) =>
        c ? trimContent(c, 2000) : null
      )
    : null

  return {
    owner,
    repo,
    metadata: {
      fullName: repoInfo.full_name,
      description: repoInfo.description ?? null,
      language: repoInfo.language ?? null,
      stars: repoInfo.stargazers_count,
      forks: repoInfo.forks_count,
      topics: repoInfo.topics ?? [],
      license: repoInfo.license?.name ?? null,
      defaultBranch: repoInfo.default_branch,
    },
    structure,
    manifests,
    entryPoints,
    existingReadme,
  }
}
