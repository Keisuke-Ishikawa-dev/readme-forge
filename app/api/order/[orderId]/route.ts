import type { NextRequest } from 'next/server'
import { getLicenseByOrder } from '@/lib/license'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params
  if (!orderId) {
    return Response.json({ error: 'Order ID required' }, { status: 400 })
  }

  const licenseKey = await getLicenseByOrder(orderId)
  if (!licenseKey) {
    return Response.json(
      { error: 'License not found yet. Payment may still be processing.' },
      { status: 404 }
    )
  }

  return Response.json({ licenseKey })
}
