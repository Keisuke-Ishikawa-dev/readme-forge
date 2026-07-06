'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

const FREE_FEATURES = [
  '1 generation per day (per IP)',
  'GPT-4o mini model',
  'Core sections: Features, Quick Start, Installation, Usage, Contributing, License',
  'Badges, TL;DR',
  'Copy & Download',
]

const PREMIUM_FEATURES = [
  'Unlimited generations',
  'GPT-4o model (noticeably better output)',
  'All Free sections',
  'Extra sections: Roadmap, FAQ, Screenshot placeholders',
  'One-time payment — no subscription',
  'License key works forever',
]

function BuyButton() {
  const [loading, setLoading] = useState(false)

  const handleBuy = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/checkout', { method: 'POST' })
      const data = (await res.json()) as { url?: string; error?: string }
      if (data.url) {
        window.location.href = data.url
      } else {
        alert(data.error ?? 'Something went wrong. Please try again.')
        setLoading(false)
      }
    } catch {
      alert('Network error. Please try again.')
      setLoading(false)
    }
  }

  return (
    <Button className="w-full" onClick={handleBuy} disabled={loading}>
      {loading ? 'Redirecting...' : 'Buy Premium — $5'}
    </Button>
  )
}

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            ReadmeForge
          </Link>
          <Link
            href="/pricing"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Pricing
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto px-4 py-16 w-full">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight mb-3">Simple pricing</h1>
          <p className="text-muted-foreground text-lg">Try free. Pay once. Use forever.</p>
          <p className="text-sm text-muted-foreground mt-1">
            Crypto payments accepted (BTC, ETH, USDT and more)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Free */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Free</CardTitle>
              <CardDescription>Good for occasional use</CardDescription>
              <p className="text-3xl font-bold mt-2">$0</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2.5">
                {FREE_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <span className="text-muted-foreground mt-0.5">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/">
                <Button variant="outline" className="w-full">
                  Start generating
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Premium */}
          <Card className="relative border-primary ring-1 ring-primary">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="bg-primary text-primary-foreground text-xs font-medium px-3 py-1 rounded-full">
                Best value
              </span>
            </div>
            <CardHeader>
              <CardTitle className="text-xl">Premium</CardTitle>
              <CardDescription>For serious projects</CardDescription>
              <p className="text-3xl font-bold mt-2">
                $5{' '}
                <span className="text-base font-normal text-muted-foreground">one-time</span>
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2.5">
                {PREMIUM_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <span className="text-primary mt-0.5">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <BuyButton />
            </CardContent>
          </Card>
        </div>

        {/* FAQ */}
        <div className="max-w-xl mx-auto mt-16 space-y-6">
          <h2 className="text-xl font-semibold text-center mb-8">FAQ</h2>
          {[
            {
              q: 'How does the license key work?',
              a: "After payment you receive a license key on screen (and save it). Paste it in the \"Premium\" mode field on the main page — it's saved in your browser. No account needed.",
            },
            {
              q: 'What payment methods are accepted?',
              a: 'Crypto only: BTC, ETH, USDT (TRC-20/ERC-20), LTC, and 100+ other coins via NOWPayments. No cards required.',
            },
            {
              q: 'Does it work with private repositories?',
              a: 'Not yet. The MVP uses public GitHub API. Private repo support via personal access token is planned.',
            },
            {
              q: 'What languages / frameworks are supported?',
              a: 'Anything on GitHub. The AI detects project type from package.json, Cargo.toml, go.mod, requirements.txt, and other manifests.',
            },
            {
              q: 'Can I use the generated README as-is?',
              a: 'Yes. Output is plain Markdown — copy it, paste it, done. Review for accuracy (especially version numbers).',
            },
          ].map(({ q, a }) => (
            <div key={q}>
              <p className="font-medium text-sm mb-1">{q}</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t mt-12">
        <div className="max-w-5xl mx-auto px-4 h-12 flex items-center justify-between text-xs text-muted-foreground">
          <span>ReadmeForge</span>
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
        </div>
      </footer>
    </div>
  )
}
