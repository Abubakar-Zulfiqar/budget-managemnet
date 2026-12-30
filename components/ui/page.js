import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function PageHeader({ title, summary, children }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{title}</h1>
        {summary && <p className="mt-1 text-[15px] text-muted-foreground">{summary}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

export function Spinner() {
  return (
    <div role="status" aria-label="Loading" className="flex justify-center py-24">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-track border-t-chart" />
    </div>
  )
}

export function ListSkeleton({ rows = 4 }) {
  return (
    <Card role="status" aria-label="Loading" className="space-y-6">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse justify-between">
          <div className="h-4 w-1/3 rounded-full bg-track" />
          <div className="h-4 w-20 rounded-full bg-track" />
        </div>
      ))}
    </Card>
  )
}

export function EmptyState({ title, message, children }) {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-[15px] text-muted-foreground">{message}</p>
      {children && <div className="mt-5">{children}</div>}
    </Card>
  )
}

export function LoadError({ what, onRetry, retrying }) {
  return (
    <EmptyState title={`Could not load your ${what}`} message="Check your connection, then try again.">
      <Button onClick={onRetry} disabled={retrying}>Try again</Button>
    </EmptyState>
  )
}

export function ProgressBar({ value, label, className }) {
  const percent = Math.round(Math.min(Math.max(value, 0), 100))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={cn('h-2 overflow-hidden rounded-full bg-track', className)}
    >
      <div className="h-full rounded-full bg-chart" style={{ width: `${percent}%` }} />
    </div>
  )
}

/** Labelled horizontal bars, longest amount first. items: [{ name, value, text }] */
export function BarList({ items }) {
  const max = Math.max(...items.map(item => item.value), 1)
  return (
    <ul className="space-y-4">
      {items.map(item => (
        <li key={item.name}>
          <div className="mb-1.5 flex justify-between gap-4 text-[15px]">
            <span className="truncate">{item.name}</span>
            <span className="shrink-0 font-semibold">{item.text}</span>
          </div>
          <div className="h-2 rounded-full bg-track" aria-hidden="true">
            <div className="h-full rounded-full bg-chart" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
