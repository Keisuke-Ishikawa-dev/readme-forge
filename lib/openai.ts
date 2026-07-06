import OpenAI from 'openai'
import type { RepoData } from './github'
import { buildSystemPrompt, buildUserPrompt } from './prompts'

// Lazy to avoid module-level throw when OPENAI_API_KEY is absent at build time
function getOpenAI(): OpenAI {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
}

const MODEL: Record<'free' | 'premium', string> = {
  free: 'gpt-4o-mini',
  premium: 'gpt-4o',
}

const MAX_TOKENS: Record<'free' | 'premium', number> = {
  free: 2500,
  premium: 4000,
}

export async function generateReadme(
  repoData: RepoData,
  mode: 'free' | 'premium'
): Promise<string> {
  const response = await getOpenAI().chat.completions.create({
    model: MODEL[mode],
    messages: [
      { role: 'system', content: buildSystemPrompt() },
      { role: 'user', content: buildUserPrompt(repoData, mode) },
    ],
    temperature: 0.7,
    max_tokens: MAX_TOKENS[mode],
  })

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('OpenAI returned an empty response')
  return content
}
