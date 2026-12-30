import test from 'node:test'
import assert from 'node:assert/strict'
import { describeDue, getCategoryTotals, getComingUp, getDailyAllowance, nearbyDay, pakistanDate } from '../lib/daily.js'

const at = (day, time = '12:00') => `2026-12-${String(day).padStart(2, '0')}T${time}:00+05:00`
const income = (amount, day = 1) => ({ amount, date: at(day) })
const now = new Date(at(18))

test('shares what is left over the remaining days, counting today', () => {
  const result = getDailyAllowance([income(160000), income(25000, 15)], [income(108100, 10)], now)
  assert.equal(result.status, 'normal')
  assert.equal(result.left, 76900)
  assert.equal(result.daysLeft, 14)
  assert.equal(result.perDay, 5492) // 5492.86 rounded down
})

test('a bill dated later this month is set aside', () => {
  const result = getDailyAllowance([income(28000)], [income(14000, 28)], now)
  assert.equal(result.perDay, 1000)
  assert.equal(result.bars[16].amount, 28000) // yesterday: not paid yet
  assert.equal(result.bars[17].amount, 14000) // today: already set aside
})

test('last day of the month', () => {
  const result = getDailyAllowance([income(5000)], [], new Date(at(31)))
  assert.equal(result.status, 'last-day')
  assert.equal(result.perDay, 5000)
})

test('everything spent, overspent, and less than Rs 1 a day', () => {
  assert.equal(getDailyAllowance([income(500)], [income(500)], now).status, 'empty')
  const over = getDailyAllowance([income(500)], [income(3700)], now)
  assert.equal(over.status, 'over')
  assert.equal(over.left, -3200)
  assert.equal(over.perDay, 0)
  assert.equal(getDailyAllowance([income(5)], [], now).status, 'small')
})

test('no income, with and without expenses', () => {
  assert.equal(getDailyAllowance([], [], now).status, 'no-income')
  const spent = getDailyAllowance([], [income(4200)], now)
  assert.equal(spent.status, 'no-income')
  assert.equal(spent.totalExpenses, 4200)
})

test('one bar per day, stepping down after today and never reaching below zero', () => {
  const { bars } = getDailyAllowance([income(14000)], [], now)
  assert.equal(bars.length, 31)
  assert.equal(bars.filter(bar => bar.kind === 'today')[0].day, 18)
  assert.deepEqual(bars.slice(17).map(bar => Math.round(bar.amount)), Array.from({ length: 14 }, (_, i) => 14000 - i * 1000))
})

test('days change at midnight in Pakistan, not in UTC', () => {
  assert.deepEqual(pakistanDate('2026-11-30T19:30:00Z'), { year: 2026, month: 12, day: 1 })
  assert.equal(getDailyAllowance([income(100)], [], new Date('2026-12-30T19:00:00Z')).daysLeft, 1)
})

test('February in leap and ordinary years', () => {
  assert.equal(getDailyAllowance([], [], new Date('2028-02-10T07:00:00Z')).daysInMonth, 29)
  assert.equal(getDailyAllowance([], [], new Date('2027-02-10T07:00:00Z')).daysInMonth, 28)
})

test('amounts that arrive as text are still added up', () => {
  assert.equal(getDailyAllowance([{ amount: '100.50', date: at(1) }, { amount: '99.50', date: at(1) }], [], now).left, 200)
})

test('loan due dates', () => {
  const due = (day, status = 'active') => describeDue({ due_date: at(day, '00:00'), status }, now)
  assert.equal(due(25).relative, 'in 7 days')
  assert.equal(due(18).relative, 'today')
  assert.equal(due(18).overdue, false)
  assert.equal(due(17).overdue, true)
  assert.equal(due(17, 'completed').overdue, false)
  assert.equal(describeDue({ due_date: null }, now).overdue, false)
})

test('nearby days are named', () => {
  assert.equal(nearbyDay(at(18, '00:30'), now), 'Today')
  assert.equal(nearbyDay(at(17, '23:59'), now), 'Yesterday')
  assert.equal(nearbyDay(at(19), now), 'Tomorrow')
  assert.equal(nearbyDay(at(16), now), null)
})

const spent = (name, amount) => ({ amount, categories: name && { name } })

test('categories are added up, largest first, with the rest as Other', () => {
  assert.deepEqual(getCategoryTotals([spent('Food', 5), spent('Rent', 20), spent('Food', 6), spent(null, 1)]), [
    { name: 'Rent', value: 20 }, { name: 'Food', value: 11 }, { name: 'Uncategorized', value: 1 },
  ])
  const many = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name, i) => spent(name, 70 - i * 10))
  assert.deepEqual(getCategoryTotals(many, 5).at(-1), { name: 'Other', value: 30 })
  assert.equal(getCategoryTotals(many.slice(0, 6), 5).at(-1).name, 'F')
})

test('a category already called Other is counted once', () => {
  const list = getCategoryTotals([spent('Other', 100), ...['B', 'C', 'D', 'E', 'F', 'G'].map(name => spent(name, 10))], 5)
  assert.equal(list.filter(category => category.name === 'Other').length, 1)
  assert.equal(list.reduce((total, category) => total + category.value, 0), 160)
})

test('coming up: overdue, then due dates, then the closest goal, without finished ones', () => {
  const loan = (id, day, status = 'active') => ({ id, status, due_date: day && at(day) })
  const goal = (id, current, target = 100) => ({ id, current, target })
  const ids = (list) => list.map(item => (item.loan || item.goal).id)
  assert.deepEqual(ids(getComingUp([loan('later', 25), loan('late', 10), loan('paid', 5, 'completed'), loan('open', null)], [goal('done', 100), goal('far', 10), goal('near', 80)], now)), ['late', 'later', 'near'])
  assert.equal(getComingUp([loan('a', 1), loan('b', 2), loan('c', 20), loan('d', 21)], [goal('g', 5)], now).length, 3)
  assert.deepEqual(getComingUp([], [], now), [])
})

test('currencies with cents are shared to the cent, always rounded down', () => {
  const result = getDailyAllowance([income(76.5)], [income(0.1)], now, 2)
  assert.equal(result.left, 76.4)
  assert.equal(result.perDay, 5.45) // 5.457 rounded down
  assert.equal(getDailyAllowance([income(0.3)], [income(0.1), income(0.2)], now, 2).status, 'empty')
  assert.equal(getDailyAllowance([income(0.05)], [], now, 2).status, 'small')
})
