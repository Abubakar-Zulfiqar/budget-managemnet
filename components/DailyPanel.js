import { LogoMark } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { useCurrency } from '@/lib/use-currency'
import { cn, plural } from '@/lib/utils'

const barColors = {
  past: 'bg-panel-past',
  today: 'bg-highlight',
  future: 'bg-panel-future',
}

function getMessage({ status, left, perDay, daysLeft }, formatCurrency, decimals) {
  switch (status) {
    case 'no-income':
      return ["Add this month's income", "Then you'll see what you can spend each day."]
    case 'over':
      return [`${formatCurrency(-left)} over`, 'You have spent more than came in this month.']
    case 'empty':
      return [`${formatCurrency(0)} a day`, 'You have spent everything that came in this month.']
    case 'small':
      return [`Under ${formatCurrency(10 ** -decimals)} a day`, `is what you can spend for the ${plural(daysLeft, 'day')} left this month.`]
    case 'last-day':
      return [`${formatCurrency(perDay)} today`, 'is what you have left on the last day of the month.']
    default:
      return [`${formatCurrency(perDay)} a day`, `is what you can spend for the ${plural(daysLeft, 'day')} left this month.`]
  }
}

/** The main figure on the overview. Pass a null allowance while it loads. */
export default function DailyPanel({ monthName, allowance, onAddIncome }) {
  return (
    <section
      aria-label="What you can spend"
      className="-mx-4 -mt-4 rounded-b-panel bg-panel p-5 pb-6 text-panel-foreground sm:-mx-6 sm:-mt-6 sm:p-6 lg:mx-0 lg:mt-0 lg:rounded-panel lg:px-9 lg:py-8"
    >
      <div className="mb-6 flex items-center justify-between lg:hidden">
        <h1 className="text-lg font-semibold">{monthName}</h1>
        <LogoMark size={36} />
      </div>
      {allowance ? <Figures monthName={monthName} allowance={allowance} onAddIncome={onAddIncome} /> : <Loading />}
    </section>
  )
}

function Figures({ monthName, allowance, onAddIncome }) {
  const { decimals, formatCurrency } = useCurrency()
  const { status, totalIncome, totalExpenses, left } = allowance
  const [figure, explanation] = getMessage(allowance, formatCurrency, decimals)
  const hasIncome = status !== 'no-income'

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
        <div>
          <p className={cn('font-bold leading-none tracking-[-0.04em]', hasIncome ? 'text-[clamp(2.5rem,5vw,4rem)]' : 'text-[clamp(2rem,4vw,3rem)]')}>
            {figure}
          </p>
          <p className="mt-3 text-[17px] text-panel-muted">{explanation}</p>
          {!hasIncome && totalExpenses > 0 && (
            <p className="mt-1 text-[17px] text-panel-muted">{formatCurrency(totalExpenses)} spent so far.</p>
          )}
        </div>
        {hasIncome ? (
          <dl className="flex w-full flex-wrap justify-between gap-x-5 gap-y-3 sm:w-auto sm:gap-x-8">
            <Total label="Came in" value={totalIncome} />
            <Total label="Spent" value={totalExpenses} />
            <Total label="Left" value={left} className="text-highlight" />
          </dl>
        ) : (
          <Button variant="highlight" onClick={onAddIncome} className="focus-visible:outline-white">Add income</Button>
        )}
      </div>
      {hasIncome && <DayBars monthName={monthName} {...allowance} />}
    </>
  )
}

function Total({ label, value, className }) {
  const { formatCurrency } = useCurrency()
  return (
    <div>
      <dt className="text-sm text-panel-muted">{label}</dt>
      <dd className={cn('mt-0.5 whitespace-nowrap text-lg font-semibold sm:text-xl', className)}>{formatCurrency(value)}</dd>
    </div>
  )
}

/** One bar per day: the balance so far, then what is left stepping down to zero */
function DayBars({ monthName, bars, today, daysInMonth, daysLeft, left }) {
  const { formatCurrency } = useCurrency()
  const highest = Math.max(...bars.map(bar => bar.amount))
  // Below zero all month: there is no shape to show
  if (highest <= 0) return null

  const shortMonth = monthName.slice(0, 3)
  const position = (today - 0.5) / daysInMonth
  // Keep the label inside the panel near either end of the month
  const shift = position < 0.15 ? 0 : position > 0.85 ? 100 : 50

  return (
    <div
      className="mt-7"
      role="img"
      aria-label={`Money left on each day of ${monthName}. ${formatCurrency(left)} today, day ${today}, with ${plural(daysLeft, 'day')} left including today.`}
    >
      <div className="flex h-24 items-end gap-[3px] sm:h-32 sm:gap-[5px]">
        {bars.map(({ day, kind, amount }) => (
          <div
            key={day}
            className={cn('min-w-0 flex-1 rounded-[3px] sm:rounded-md', barColors[kind])}
            style={{ height: `${Math.max((amount / highest) * 100, 4)}%` }}
          />
        ))}
      </div>
      <div className="relative mt-2.5 flex justify-between text-sm text-panel-muted">
        <span className={cn(position < 0.32 && 'invisible')}>1 {shortMonth}</span>
        <span
          className="absolute whitespace-nowrap font-semibold text-highlight"
          style={{ left: `${position * 100}%`, transform: `translateX(-${shift}%)` }}
        >
          Today, {today} {shortMonth}
        </span>
        <span className={cn(position > 0.68 && 'invisible')}>{daysInMonth} {shortMonth}</span>
      </div>
    </div>
  )
}

function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse">
      <div className="h-12 w-64 max-w-full rounded-control bg-panel-future lg:h-16" />
      <div className="mt-3 h-5 w-80 max-w-full rounded-full bg-panel-future" />
      <div className="mt-7 h-40 rounded-control bg-panel-future/50" />
    </div>
  )
}
