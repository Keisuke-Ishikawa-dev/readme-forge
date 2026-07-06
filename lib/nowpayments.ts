interface InvoiceResponse {
  id: string
  invoice_url: string
  order_id: string
}

interface CreateInvoiceParams {
  orderId: string
  successUrl: string
  cancelUrl: string
  ipnCallbackUrl: string
}

export async function createInvoice(params: CreateInvoiceParams): Promise<string> {
  const apiKey = process.env.NOWPAYMENTS_API_KEY
  if (!apiKey) throw new Error('NOWPAYMENTS_API_KEY not configured')

  const res = await fetch('https://api.nowpayments.io/v1/invoice', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      price_amount: 5,
      price_currency: 'usd',
      order_id: params.orderId,
      order_description: 'ReadmeForge Premium — unlimited generations, GPT-4o, lifetime access',
      ipn_callback_url: params.ipnCallbackUrl,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
    }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`NOWPayments error ${res.status}: ${text}`)
  }

  const data = (await res.json()) as InvoiceResponse
  return data.invoice_url
}
