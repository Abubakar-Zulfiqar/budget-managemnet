'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import DailyPanel from '@/components/DailyPanel'
import QuickAddTransaction from '@/components/QuickAddTransaction'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { BarList, LoadError } from '@/components/ui/page'
import { useAuth } from '@/contexts/AuthContext'
import { fetchWithAuth } from '@/lib/api-utils'
import { getCategoryTotals, getComingUp, getDailyAllowance, nearbyDay, pakistanDate } from '@/lib/daily'
import { useCurrency } from '@/lib/use-currency'
import { cn, formatDate, formatShortDate, getMonthName } from '@/lib/utils'

const getJson = async (url) => (await fetchWithAuth(url)).json()

export default function Dashboard() {
  const { decimals } = useCurrency()
  const [quickAdd, setQuickAdd] = useState(null) // 'income', 'expense' or null
  const { user } = useAuth()
  const { year, month } = pakistanDate()
  const monthName = getMonthName(month - 1)

  const { data, isPending, isLoadingError, isFetching, refetch } = useQuery({
    queryKey: ['dashboard', year, month],
    queryFn: async () => {
      const [{ incomes }, { expenses }, { loans }, { savings }] = await Promise.all([
        getJson(`/api/income?month=${month}&year=${year}`),
        getJson(`/api/expenses?month=${month}&year=${year}`),
        getJson('/api/loans'),
        getJson('/api/savings')
      ])
      return { incomes: incomes || [], expenses: expenses || [], loans: loans || [], savings: savings || [] }
    },
    enabled: !!user,
    refetchOnWindowFocus: true,
    staleTime: 30000 // 30 seconds
  })

  return (
    <>
      <header className="hidden items-center justify-between lg:flex">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{monthName}</h1>
        <Button variant="highlight" onClick={() => setQuickAdd('expense')}>
          <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
          Add transaction
        </Button>
      </header>

      {isLoadingError ? (
        <LoadError what="overview" onRetry={() => refetch()} retrying={isFetching} />
      ) : (
        <DailyPanel
          monthName={monthName}
          allowance={isPending ? null : getDailyAllowance(data.incomes, data.expenses, new Date(), decimals)}
          onAddIncome={() => setQuickAdd('income')}
        />
      )}

      {data && <Details {...data} />}

      {quickAdd && <QuickAddTransaction initialType={quickAdd} onClose={() => setQuickAdd(null)} />}
    </>
  )
}

function Details({ incomes, expenses, loans, savings }) {
  const { formatCurrency } = useCurrency()
  const categories = getCategoryTotals(expenses, 5).map(category => ({ ...category, text: formatCurrency(category.value) }))
  const comingUp = getComingUp(loans, savings)
  const latest = [
    ...incomes.map(income => ({ ...income, name: income.source, positive: true })),
    ...expenses.map(expense => {
      const category = expense.categories?.name || 'Uncategorized'
      return { ...expense, name: expense.note || category, category: expense.note && category }
    })
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)

  return (
    <div className="grid gap-x-10 gap-y-9 pt-2 md:grid-cols-2 xl:grid-cols-3">
      <Section title="Coming up" className="xl:order-3">
        {comingUp.length === 0 ? (
          <Nothing>No loans due and no savings goals in progress.</Nothing>
        ) : (
          <ul className="space-y-3">
            {comingUp.map(item => <ComingUpItem key={(item.loan || item.goal).id} item={item} />)}
          </ul>
        )}
      </Section>

      <Section title="Latest" href="/expenses" linkText="All expenses" className="xl:order-2">
        {latest.length === 0 ? (
          <Nothing>Nothing added this month yet.</Nothing>
        ) : (
          <ul className="space-y-3.5">
            {latest.map(entry => {
              const day = nearbyDay(entry.date) || formatShortDate(entry.date)
              return (
                <li key={entry.id} className="flex items-center justify-between gap-4 text-[15px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{entry.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {entry.category ? `${day} in ${entry.category}` : day}
                    </p>
                  </div>
                  <span className={cn('shrink-0 font-semibold', entry.positive && 'text-positive')}>
                    {entry.positive && '+'}{formatCurrency(entry.amount)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <Section title="Where it went" href="/reports" linkText="Full report" className="xl:order-1">
        {categories.length === 0 ? <Nothing>No spending this month yet.</Nothing> : <BarList items={categories} />}
      </Section>
    </div>
  )
}

function Section({ title, href, linkText, className, children }) {
  return (
    <section className={cn('min-w-0', className)}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {href && <Link href={href} className={buttonVariants({ variant: 'link', size: 'text' })}>{linkText}</Link>}
      </div>
      {children}
    </section>
  )
}

function Nothing({ children }) {
  return <p className="text-[15px] text-muted-foreground">{children}</p>
}

function ComingUpItem({ item }) {
  const { formatCurrency } = useCurrency()
  if (item.type === 'goal') {
    const { goal, progress } = item
    return (
      <Card as="li" className="px-5 py-4 sm:px-5 sm:py-4">
        <p className="text-[15px] font-semibold">{goal.goal_name} is {Math.floor(progress)}% there</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{formatCurrency(goal.current)} of {formatCurrency(goal.target)}</p>
      </Card>
    )
  }

  const { loan, overdue, relative } = item
  const amount = formatCurrency(loan.remaining_amount)
  return (
    <Card as="li" className="px-5 py-4 sm:px-5 sm:py-4">
      <p className="text-[15px] font-semibold">
        {loan.loan_type === 'given' ? `${loan.person_name} owes you ${amount}` : `You owe ${loan.person_name} ${amount}`}
      </p>
      <p className={cn('mt-0.5 text-sm', overdue ? 'font-medium text-destructive' : 'text-muted-foreground')}>
        {overdue ? `Overdue since ${formatDate(loan.due_date)}` : `Due ${relative}, on ${formatDate(loan.due_date)}`}
      </p>
    </Card>
  )
}
