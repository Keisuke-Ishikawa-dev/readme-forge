'use client'

import { Button } from '@/components/ui/button'

interface DownloadButtonProps {
  content: string
  filename: string
}

export function DownloadButton({ content, filename }: DownloadButtonProps) {
  const download = () => {
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Button variant="outline" size="sm" onClick={download}>
      Download .md
    </Button>
  )
}
