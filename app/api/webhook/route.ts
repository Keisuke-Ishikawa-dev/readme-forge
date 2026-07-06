import { createHmac, timingSafeEqual } from 'crypto'
import type { NextRequest } from 'next/server'
import { createLicense } from '@/lib/license'

interface NOWPaymentsWebhook {
  payment_id: number
  payment_status: string
  order_id: string
  price_amount: number
  price_currency: string
  pay_currency: string
  actually_paid: number
}

function verifySignature(
  payload: Record<string, unknown>,
  signature: string,
  secret: string
): boolean {
  try {
    // NOWPayments: HMAC-SHA512 of JSON with keys sorted alphabetically
    const sorted = Object.keys(payload)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = payload[k]
        return acc
      }, {})
    const digest = createHmac('sha512', secret)
      .update(JSON.stringify(sorted))
      .digest('hex')
    return timingSafeEqual(
      Buffer.from(signature.toLowerCase()),
      Buffer.from(digest.toLowerCase())
    )
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  const secret = process.env.NOWPAYMENTS_IPN_SECRET
  if (!secret) {
    console.error('[webhook] NOWPAYMENTS_IPN_SECRET not configured')
    return Response.json({ error: 'Webhook not configured' }, { status: 500 })
  }

  const signature = request.headers.get('x-nowpayments-sig')
  if (!signature) {
    return Response.json({ error: 'Missing signature' }, { status: 401 })
  }

  let payload: NOWPaymentsWebhook
  try {
    payload = (await request.json()) as NOWPaymentsWebhook
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!verifySignature(payload as unknown as Record<string, unknown>, signature, secret)) {
    console.warn('[webhook] Invalid signature, payment_id:', payload.payment_id)
    return Response.json({ error: 'Invalid signature' }, { status: 401 })
  }

  console.log('[webhook]', payload.payment_status, 'order:', payload.order_id)

  if (payload.payment_status === 'finished' || payload.payment_status === 'confirmed') {
    try {
      const key = await createLicense(payload.order_id)
      console.log('[webhook] License created for order:', payload.order_id, key.slice(0, 9) + '...')
    } catch (err) {
      console.error('[webhook] Failed to create license:', err)
      return Response.json({ error: 'License creation failed' }, { status: 500 })
    }
  }

  return Response.json({ received: true })
}
