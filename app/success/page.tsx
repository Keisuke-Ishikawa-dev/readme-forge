'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

function SuccessContent() {
  const searchParams = useSearchParams()
  const orderId = searchParams.get('orderId')

  const [licenseKey, setLicenseKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!orderId) {
      setError('No order ID found in URL.')
      return
    }

    let cancelled = false

    const poll = async (retries = 0) => {
      if (cancelled) return
      try {
        const res = await fetch(`/api/order/${orderId}`)
        if (res.ok) {
          const data = (await res.json()) as { licenseKey: string }
          if (!cancelled) setLicenseKey(data.licenseKey)
          return
        }
        if (res.status === 404 && retries < 20) {
          setTimeout(() => poll(retries + 1), 3000)
        } else {
          if (!cancelled)
            setError(
              'Could not retrieve your license key. Contact support with your order ID.'
            )
        }
      } catch {
        if (!cancelled) setError('Network error. Please refresh the page.')
      }
    }

    poll()
    return () => {
      cancelled = true
    }
  }, [orderId])

  const copy = async () => {
    if (!licenseKey) return
    await navigator.clipboard.writeText(licenseKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-6">
        {!licenseKey && !error && (
          <>
            <div className="text-5xl">⏳</div>
            <h1 className="text-2xl font-bold">Confirming payment...</h1>
            <p className="text-muted-foreground">
              This usually takes 1–3 minutes. Do not close this tab.
            </p>
          </>
        )}

        {licenseKey && (
          <>
            <div className="text-5xl">✅</div>
            <h1 className="text-2xl font-bold">Payment confirmed!</h1>
            <p className="text-muted-foreground">Your ReadmeForge Premium license key:</p>
            <div className="bg-muted rounded-lg p-4 font-mono text-lg tracking-widest break-all select-all">
              {licenseKey}
            </div>
            <Button onClick={copy} className="w-full">
              {copied ? 'Copied!' : 'Copy License Key'}
            </Button>
            <p className="text-sm text-muted-foreground">
              Save this key — it&apos;s your lifetime access. Paste it on the{' '}
              <Link href="/" className="underline underline-offset-2">
                main page
              </Link>{' '}
              when switching to Premium mode.
            </p>
            {orderId && (
              <p className="text-xs text-muted-foreground">
                Order ID: <span className="font-mono">{orderId}</span>
              </p>
            )}
          </>
        )}

        {error && (
          <>
            <div className="text-5xl">❌</div>
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="text-muted-foreground">{error}</p>
            {orderId && (
              <p className="text-xs text-muted-foreground">
                Order ID: <span className="font-mono">{orderId}</span>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  )
}
