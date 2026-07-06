import { z } from 'zod'

function isGitHubUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.hostname === 'github.com'
  } catch {
    return false
  }
}

export const generateRequestSchema = z.object({
  url: z
    .string()
    .min(1, 'URL is required')
    .url('Invalid URL format')
    .refine(isGitHubUrl, { message: 'Must be a GitHub repository URL (github.com)' }),
  mode: z.enum(['free', 'premium']).default('free'),
  licenseKey: z.string().optional(),
})

export type GenerateRequest = z.infer<typeof generateRequestSchema>
