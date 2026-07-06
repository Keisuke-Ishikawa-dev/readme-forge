import { randomUUID } from 'crypto'
import type { NextRequest } from 'next/server'
import { createInvoice } from '@/lib/nowpayments'

export async function POST(request: NextRequest) {
  try {
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin

    const orderId = randomUUID()

    const invoiceUrl = await createInvoice({
      orderId,
      successUrl: `${siteUrl}/success?orderId=${orderId}`,
      cancelUrl: `${siteUrl}/pricing`,
      ipnCallbackUrl: `${siteUrl}/api/webhook`,
    })

    return Response.json({ url: invoiceUrl })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[checkout]', msg)
    return Response.json(
      { error: 'Failed to create payment. Please try again.' },
      { status: 500 }
    )
  }
}
