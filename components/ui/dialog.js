'use client'

import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled])'

/**
 * Pop-up window: a sheet from the bottom on phones, centred on larger screens.
 * Closes with Escape, keeps keyboard focus inside, and returns it on close.
 */
export function Dialog({ title, description, onClose, className, children }) {
  const panel = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const opener = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current.focus()

    return () => {
      document.body.style.overflow = overflow
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  // Listen on the page, because focus can fall outside the panel (after a click on the backdrop, say)
  useEffect(() => {
    const handleKeyDown = (event) => {
      // The calendar handles its own keys first
      if (event.defaultPrevented) return
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return

      const items = [...panel.current.querySelectorAll(FOCUSABLE)].filter(item => item.tabIndex >= 0 && item.offsetParent)
      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement
      const outside = !panel.current.contains(current)
      if (event.shiftKey && (outside || current === first || current === panel.current)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && (outside || current === last)) {
        event.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // A stray click must not throw away a half-filled form
  const handleBackdropClick = () => {
    if (!panel.current.querySelector('form')) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-[#061E1E]/60" onClick={handleBackdropClick} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'relative max-h-[92dvh] w-full overflow-y-auto rounded-t-panel bg-card p-5 text-card-foreground outline-none sm:max-w-lg sm:rounded-panel sm:p-7',
          className
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0 pt-2">
            <h2 id={titleId} className="text-xl font-semibold tracking-tight">{title}</h2>
            {description && <p className="mt-1 text-[15px] text-muted-foreground">{description}</p>}
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close" className="-mr-2 shrink-0">
            <X className="h-5 w-5" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ConfirmDialog({ title, message, confirmLabel, pending, onConfirm, onClose }) {
  return (
    <Dialog title={title} description={message} onClose={onClose} className="sm:max-w-md">
      <DialogActions>
        <Button variant="destructive" onClick={onConfirm} disabled={pending}>
          {pending ? 'Deleting...' : confirmLabel}
        </Button>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  )
}

export function DialogActions({ children }) {
  return <div className="flex flex-wrap gap-3 pt-2 [&>*]:flex-1">{children}</div>
}
