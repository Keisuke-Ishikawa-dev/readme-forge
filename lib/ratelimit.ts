import { Redis } from '@upstash/redis'
import { Ratelimit } from '@upstash/ratelimit'

let ratelimit: Ratelimit | null = null

function getRatelimit(): Ratelimit | null {
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) return null

  if (!ratelimit) {
    const redis = new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    })
    ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(1, '24 h'),
      prefix: 'readme-forge:rl',
    })
  }

  return ratelimit
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  reset: number
}

export async function checkRateLimit(ip: string): Promise<RateLimitResult> {
  const rl = getRatelimit()

  // KV not configured — allow all (dev / missing env)
  if (!rl) return { allowed: true, remaining: 999, reset: 0 }

  const result = await rl.limit(ip)
  return {
    allowed: result.success,
    remaining: result.remaining,
    reset: result.reset,
  }
}
