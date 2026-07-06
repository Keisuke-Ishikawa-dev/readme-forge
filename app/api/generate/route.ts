import type { NextRequest } from 'next/server'
import { generateRequestSchema } from '@/lib/zod-schemas'
import { parseGitHubUrl, fetchRepoData } from '@/lib/github'
import { generateReadme } from '@/lib/openai'
import { checkRateLimit } from '@/lib/ratelimit'
import { validateLicense } from '@/lib/license'

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return request.headers.get('x-real-ip') ?? '127.0.0.1'
}

export async function POST(request: NextRequest) {
  // 1. Parse body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  // 2. Validate
  const validation = generateRequestSchema.safeParse(body)
  if (!validation.success) {
    return Response.json(
      { error: validation.error.issues[0]?.message ?? 'Invalid request' },
      { status: 400 }
    )
  }

  const { url, mode, licenseKey } = validation.data

  // 3. Rate limit (free) or license validation (premium)
  if (mode === 'free') {
    const ip = getClientIp(request)
    const rl = await checkRateLimit(ip)
    if (!rl.allowed) {
      const resetIn = Math.ceil((rl.reset - Date.now()) / 1000 / 60)
      return Response.json(
        {
          error: `Free tier limit reached (1 generation per 24h). Resets in ~${resetIn} minutes. Upgrade to Premium for unlimited generations.`,
          limitReached: true,
        },
        { status: 429 }
      )
    }
  } else {
    if (!licenseKey) {
      return Response.json(
        { error: 'A license key is required for Premium mode. Get yours at /pricing.' },
        { status: 403 }
      )
    }
    const valid = await validateLicense(licenseKey)
    if (!valid) {
      return Response.json(
        { error: 'Invalid or inactive license key. Check your key or contact support.' },
        { status: 403 }
      )
    }
  }

  // 4. Parse GitHub URL
  const parsed = parseGitHubUrl(url)
  if (!parsed) {
    return Response.json(
      {
        error:
          'Could not parse GitHub repository URL. Expected: https://github.com/owner/repo',
      },
      { status: 400 }
    )
  }
  const { owner, repo } = parsed

  // 5. Fetch repo data from GitHub
  let repoData: Awaited<ReturnType<typeof fetchRepoData>>
  try {
    repoData = await fetchRepoData(owner, repo)
  } catch (err) {
    const status = (err as { status?: number }).status
    if (status === 404) {
      return Response.json(
        { error: `Repository "${owner}/${repo}" not found or is private.` },
        { status: 404 }
      )
    }
    if (status === 403) {
      console.error('[generate] GitHub 403:', err)
      return Response.json(
        { error: 'GitHub API rate limit reached. Please try again in an hour.' },
        { status: 429 }
      )
    }
    console.error('[generate] GitHub fetch error:', err)
    return Response.json(
      { error: 'Failed to fetch repository data from GitHub.' },
      { status: 502 }
    )
  }

  // 6. Generate README via OpenAI
  let readme: string
  try {
    readme = await generateReadme(repoData, mode)
  } catch (err) {
    console.error('[generate] OpenAI error:', err)
    return Response.json(
      { error: 'Failed to generate README. Please try again.' },
      { status: 500 }
    )
  }

  console.log(`[generate] OK ${repoData.metadata.fullName} mode=${mode}`)

  return Response.json({
    readme,
    repoFullName: repoData.metadata.fullName,
  })
}
