'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { ReadmePreview } from '@/components/ReadmePreview'
import { CopyButton } from '@/components/CopyButton'
import { DownloadButton } from '@/components/DownloadButton'

type Phase =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'result'; readme: string; repoFullName: string }
  | { kind: 'error'; message: string; limitReached?: boolean }

export default function Home() {
  const [url, setUrl] = useState('')
  const [mode, setMode] = useState<'free' | 'premium'>('free')
  const [licenseKey, setLicenseKey] = useState('')
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })

  useEffect(() => {
    const saved = localStorage.getItem('rf-license-key')
    if (saved) setLicenseKey(saved)
  }, [])

  const saveLicenseKey = (key: string) => {
    setLicenseKey(key)
    localStorage.setItem('rf-license-key', key)
  }

  const generate = async () => {
    const trimmed = url.trim()
    if (!trimmed) return
    setPhase({ kind: 'loading' })

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: trimmed,
          mode,
          licenseKey: mode === 'premium' && licenseKey ? licenseKey : undefined,
        }),
      })
      const data: { readme?: string; repoFullName?: string; error?: string; limitReached?: boolean } =
        await res.json()

      if (!res.ok || !data.readme) {
        setPhase({
          kind: 'error',
          message: data.error ?? 'Something went wrong. Please try again.',
          limitReached: data.limitReached,
        })
        return
      }

      setPhase({ kind: 'result', readme: data.readme, repoFullName: data.repoFullName ?? '' })
    } catch {
      setPhase({ kind: 'error', message: 'Network error. Check your connection and try again.' })
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b sticky top-0 bg-background/80 backdrop-blur-sm z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <span className="font-semibold tracking-tight">ReadmeForge</span>
          <Link href="/pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Pricing
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto px-4 py-12 w-full">
        {/* Hero */}
        <div className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4 leading-tight">
            Generate a killer README<br className="hidden sm:block" /> in 30 seconds
          </h1>
          <p className="text-lg text-muted-foreground max-w-lg mx-auto">
            Paste a GitHub URL. AI reads your code and writes the README
            you would&rsquo;ve written if you had time.
          </p>
        </div>

        {/* Input */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="flex gap-2 mb-3">
            <Input
              placeholder="https://github.com/owner/repo"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && generate()}
              className="text-base h-11"
              disabled={phase.kind === 'loading'}
            />
            <Button
              onClick={generate}
              disabled={phase.kind === 'loading' || !url.trim()}
              className="shrink-0 h-11 px-6"
            >
              {phase.kind === 'loading' ? 'Generating…' : 'Generate'}
            </Button>
          </div>

          {/* Mode selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground mr-1">Mode:</span>
            {(['free', 'premium'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-3 py-1 rounded-full border text-xs transition-colors ${
                  mode === m
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                {m === 'free' ? 'Free · 1/day · GPT-4o mini' : 'Premium · Unlimited · GPT-4o'}
              </button>
            ))}
            {mode === 'premium' && (
              <Input
                placeholder="License key"
                value={licenseKey}
                onChange={(e) => saveLicenseKey(e.target.value)}
                className="h-7 text-xs w-44 ml-1"
              />
            )}
          </div>
        </div>

        {/* Loading */}
        {phase.kind === 'loading' && (
          <div className="max-w-3xl mx-auto space-y-3 animate-pulse">
            <Skeleton className="h-8 w-3/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/5" />
            <div className="pt-2">
              <Skeleton className="h-36 w-full" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        )}

        {/* Error */}
        {phase.kind === 'error' && (
          <div className="max-w-xl mx-auto rounded-lg border border-destructive/20 bg-destructive/5 p-5 text-center">
            <p className="text-sm text-destructive mb-4">{phase.message}</p>
            {phase.limitReached ? (
              <Link href="/pricing">
                <Button size="sm">Get Premium →</Button>
              </Link>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setPhase({ kind: 'idle' })}>
                Try again
              </Button>
            )}
          </div>
        )}

        {/* Result */}
        {phase.kind === 'result' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Generated for{' '}
                <a
                  href={`https://github.com/${phase.repoFullName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-foreground hover:underline"
                >
                  {phase.repoFullName}
                </a>
              </p>
              <Button size="sm" variant="ghost" onClick={() => setPhase({ kind: 'idle' })}>
                ← New
              </Button>
            </div>

            <Tabs defaultValue="preview">
              <div className="flex items-center justify-between mb-3">
                <TabsList>
                  <TabsTrigger value="preview">Preview</TabsTrigger>
                  <TabsTrigger value="raw">Raw</TabsTrigger>
                </TabsList>
                <div className="flex gap-2">
                  <CopyButton content={phase.readme} />
                  <DownloadButton
                    content={phase.readme}
                    filename={`${phase.repoFullName.replace('/', '-')}-README.md`}
                  />
                </div>
              </div>

              <TabsContent value="preview">
                <div className="border rounded-lg p-6 bg-card min-h-64">
                  <ReadmePreview content={phase.readme} />
                </div>
              </TabsContent>

              <TabsContent value="raw">
                <div className="border rounded-lg p-4 bg-zinc-950 min-h-64 overflow-auto">
                  <pre className="text-sm text-zinc-300 font-mono whitespace-pre-wrap break-words leading-relaxed">
                    {phase.readme}
                  </pre>
                </div>
              </TabsContent>
            </Tabs>

            {/* Premium upsell */}
            {mode === 'free' && (
              <div className="border rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-muted/30">
                <div>
                  <p className="text-sm font-medium">Want unlimited + deeper analysis?</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Premium uses GPT-4o with extra sections: Roadmap, FAQ, Screenshot placeholders.
                  </p>
                </div>
                <Link href="/pricing" className="shrink-0">
                  <Button size="sm">$5 lifetime →</Button>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* How it works — idle only */}
        {phase.kind === 'idle' && (
          <div className="mt-8">
            <p className="text-center text-xs font-medium text-muted-foreground uppercase tracking-widest mb-8">
              How it works
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl mx-auto text-center">
              {[
                { n: '1', title: 'Paste URL', desc: 'Any public GitHub repository URL' },
                {
                  n: '2',
                  title: 'AI reads your code',
                  desc: 'Dependencies, entry points, project structure',
                },
                {
                  n: '3',
                  title: 'Get README',
                  desc: 'Badges, Quick Start, Features — copy or download',
                },
              ].map(({ n, title, desc }) => (
                <div key={n}>
                  <div className="w-9 h-9 rounded-full border-2 border-muted-foreground/30 flex items-center justify-center mx-auto mb-3 text-sm font-semibold text-muted-foreground">
                    {n}
                  </div>
                  <p className="font-medium text-sm mb-1">{title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t mt-12">
        <div className="max-w-5xl mx-auto px-4 h-12 flex items-center justify-between text-xs text-muted-foreground">
          <span>ReadmeForge</span>
          <Link href="/pricing" className="hover:text-foreground transition-colors">
            Pricing
          </Link>
        </div>
      </footer>
    </div>
  )
}
