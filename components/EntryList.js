import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { dayNumber, nearbyDay } from '@/lib/daily'
import { useCurrency } from '@/lib/use-currency'
import { cn, formatDate } from '@/lib/utils'

/** Edit and delete buttons for one row. `name` tells screen readers which row. */
export function RowActions({ name, onEdit, onDelete }) {
  return (
    <div className="-mr-2.5 flex shrink-0">
      <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${name}`} title="Edit" className="text-muted-foreground">
        <Pencil className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" onClick={onDelete} aria-label={`Delete ${name}`} title="Delete" className="text-muted-foreground hover:text-destructive">
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  )
}

/**
 * Money entries grouped by day, newest first as the API returns them.
 * Each entry needs an id, date, amount and title, plus an optional detail.
 */
export default function EntryList({ entries, positive, onEdit, onDelete }) {
  const { formatCurrency } = useCurrency()
  const days = []
  for (const entry of entries) {
    const number = dayNumber(entry.date)
    if (days.at(-1)?.number !== number) days.push({ number, date: entry.date, entries: [] })
    days.at(-1).entries.push(entry)
  }

  return (
    <div className="space-y-6">
      {days.map(day => {
        const nearby = nearbyDay(day.date)
        return (
          <section key={day.number}>
            <h2 className="mb-2 px-1 text-[15px] font-semibold">
              {nearby ? `${nearby}, ${formatDate(day.date)}` : formatDate(day.date)}
            </h2>
            <Card className="divide-y px-5 py-1 sm:px-6 sm:py-1">
              {day.entries.map(entry => (
                <div key={entry.id} className="flex min-h-16 items-center gap-3 py-2">
                  <div className="min-w-0 flex-1 text-[15px]">
                    <p className="break-words font-medium">{entry.title}</p>
                    {entry.detail && <p className="break-words text-sm text-muted-foreground">{entry.detail}</p>}
                  </div>
                  <span className={cn('shrink-0 text-[15px] font-semibold', positive && 'text-positive')}>
                    {positive && '+'}{formatCurrency(entry.amount)}
                  </span>
                  <RowActions name={`${entry.title}, ${formatCurrency(entry.amount)}`} onEdit={() => onEdit(entry)} onDelete={() => onDelete(entry)} />
                </div>
              ))}
            </Card>
          </section>
        )
      })}
    </div>
  )
}
