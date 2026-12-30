// The daily figure: what is left this month, shared over the days still to come.
// Days and months follow Pakistan time (UTC+5, no daylight saving).

const PAKISTAN_OFFSET = 5 * 60 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

/** Whole days since 1970 in Pakistan, so two dates can be compared by day */
export function dayNumber(date) {
  return Math.floor((new Date(date).getTime() + PAKISTAN_OFFSET) / DAY)
}

/** Calendar date in Pakistan. Months run from 1 to 12. */
export function pakistanDate(date = new Date()) {
  const shifted = new Date(new Date(date).getTime() + PAKISTAN_OFFSET)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  }
}

const sum = (entries) => entries.reduce((total, entry) => total + Number(entry.amount), 0)

/**
 * @param incomes, expenses - this month's entries, each with an amount and date
 * @param decimals - digits after the point in the user's currency; figures are rounded to that
 * @returns status: 'no-income' | 'over' | 'empty' | 'small' | 'last-day' | 'normal',
 *   the totals, and one bar per day of the month
 */
export function getDailyAllowance(incomes, expenses, now = new Date(), decimals = 0) {
  const { year, month, day: today } = pakistanDate(now)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const daysLeft = daysInMonth - today + 1

  const totalIncome = sum(incomes)
  const totalExpenses = sum(expenses)
  // Count in the smallest unit (such as cents) so rounding down stays exact
  const unit = 10 ** decimals
  const leftUnits = Math.round((totalIncome - totalExpenses) * unit) || 0
  const left = leftUnits / unit
  const perDay = Math.max(Math.floor(leftUnits / daysLeft), 0) / unit

  let status = 'normal'
  if (totalIncome === 0) status = 'no-income'
  else if (left < 0) status = 'over'
  else if (left === 0) status = 'empty'
  else if (daysLeft === 1) status = 'last-day'
  else if (perDay === 0) status = 'small'

  const upTo = (entries, day) => sum(entries.filter(entry => pakistanDate(entry.date).day <= day))

  const bars = Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1
    if (day < today) {
      return { day, kind: 'past', amount: upTo(incomes, day) - upTo(expenses, day) }
    }
    if (day === today) return { day, kind: 'today', amount: left }
    return { day, kind: 'future', amount: left * (1 - (day - today) / daysLeft) }
  })

  return { status, year, month, today, daysInMonth, daysLeft, totalIncome, totalExpenses, left, perDay, bars }
}

/** Whether a loan is overdue and how to describe its due date */
export function describeDue(loan, now = new Date()) {
  if (!loan.due_date) return { days: Infinity, overdue: false, relative: null }
  const days = dayNumber(loan.due_date) - dayNumber(now)
  const unpaid = loan.status !== 'completed'
  let relative = `in ${days} days`
  if (days === 0) relative = 'today'
  if (days === 1) relative = 'tomorrow'
  if (days < 0) relative = null
  return { days, overdue: unpaid && days < 0, relative }
}

/** 'Today', 'Yesterday' or 'Tomorrow' for a nearby date, otherwise null */
export function nearbyDay(date, now = new Date()) {
  return { '-1': 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[dayNumber(date) - dayNumber(now)] ?? null
}

/**
 * Spending per category, largest first.
 * With a limit, everything after it is added up as "Other".
 */
export function getCategoryTotals(expenses, limit = Infinity) {
  const totals = new Map()
  for (const expense of expenses) {
    const name = expense.categories?.name || 'Uncategorized'
    totals.set(name, (totals.get(name) || 0) + Number(expense.amount))
  }
  const sorted = [...totals].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  // One leftover category takes the same space under its own name
  if (sorted.length <= limit + 1) return sorted

  const shown = sorted.slice(0, limit).filter(category => category.name !== 'Other')
  const named = shown.reduce((total, category) => total + category.value, 0)
  return [...shown, { name: 'Other', value: sum(expenses) - named }]
}

/**
 * What needs attention next, at most three items: overdue loans, then loans by
 * due date, then the savings goal closest to done. Finished ones are left out.
 */
export function getComingUp(loans, savings, now = new Date()) {
  const due = loans
    .filter(loan => loan.status !== 'completed' && loan.due_date)
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
    .map(loan => ({ type: 'loan', loan, ...describeDue(loan, now) }))

  const [goal] = savings
    .filter(saving => Number(saving.current) < Number(saving.target))
    .map(saving => ({ type: 'goal', goal: saving, progress: (saving.current / saving.target) * 100 }))
    .sort((a, b) => b.progress - a.progress)

  return [...due, ...(goal ? [goal] : [])].slice(0, 3)
}
