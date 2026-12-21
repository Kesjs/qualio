'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { btnSecondary } from '@/lib/ui'

export function CopyButton({ text, label = 'Copier' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button type="button" onClick={handleCopy} className={btnSecondary} title={label}>
      {copied ? (
        <>
          <Check className="h-4 w-4" />
          <span>Copié !</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4" />
          <span>{label}</span>
        </>
      )}
    </button>
  )
}
