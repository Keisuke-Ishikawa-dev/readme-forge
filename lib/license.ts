import { Redis } from '@upstash/redis'
import { randomBytes } from 'crypto'

function getRedis(): Redis {
  const url = process.env.KV_REST_API_URL
  const token = process.env.KV_REST_API_TOKEN
  if (!url || !token) throw new Error('KV_REST_API_URL and KV_REST_API_TOKEN are required for license management')
  return new Redis({ url, token })
}

function generateKey(): string {
  const hex = randomBytes(8).toString('hex').toUpperCase()
  return `RMFG-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`
}

export async function createLicense(orderId: string): Promise<string> {
  const redis = getRedis()

  // Idempotent — return existing key if already created for this order
  const existing = await redis.get<string>(`order:${orderId}`)
  if (existing) return existing

  const key = generateKey()

  await Promise.all([
    redis.set(`license:${key}`, { orderId, createdAt: Date.now() }),
    redis.set(`order:${orderId}`, key),
  ])

  return key
}

export async function validateLicense(key: string): Promise<boolean> {
  if (!key || key.trim().length < 8) return false
  try {
    const redis = getRedis()
    const data = await redis.get(`license:${key.trim().toUpperCase()}`)
    return data !== null
  } catch {
    return false
  }
}

export async function getLicenseByOrder(orderId: string): Promise<string | null> {
  try {
    const redis = getRedis()
    return await redis.get<string>(`order:${orderId}`)
  } catch {
    return null
  }
}
