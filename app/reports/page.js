'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import * as XLSX from 'xlsx'
import Papa from 'papaparse'
import AppShell from '@/components/AppShell'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { BarList, ListSkeleton, LoadError, PageHeader } from '@/components/ui/page'
import { Select } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { fetchWithAuth } from '@/lib/api-utils'
import { describeDue, getCategoryTotals, pakistanDate } from '@/lib/daily'
import { useCurrency } from '@/lib/use-currency'
import { cn, getMonthName } from '@/lib/utils'

const getJson = async (url) => (await fetchWithAuth(url)).json()
const sumAmounts = (entries) => entries.reduce((sum, entry) => sum + entry.amount, 0)

const sumRemaining = (loans, type) => loans
  .filter(loan => loan.loan_type === type)
  .reduce((sum, loan) => sum + parseFloat(loan.remaining_amount), 0)

/** "12% more than last month" */
function compare(current, previous, nothingBefore) {
  if (!previous) return nothingBefore
  const change = Math.round(((current - previous) / previous) * 100)
  if (change === 0) return 'About the same as last month'
  return `${Math.abs(change)}% ${change > 0 ? 'more' : 'less'} than last month`
}

export default function ReportsPage() {
  const { currency } = useCurrency()
  const thisMonth = pakistanDate()
  const [selectedMonth, setSelectedMonth] = useState(thisMonth.month)
  const [selectedYear, setSelectedYear] = useState(thisMonth.year)
  const { user } = useAuth()

  const { data: reportData, isPending, isLoadingError, isFetching, refetch } = useQuery({
    queryKey: ['reports', selectedYear, selectedMonth],
    queryFn: async () => {
      const period = `month=${selectedMonth}&year=${selectedYear}`
      const previous = selectedMonth === 1
        ? `month=12&year=${selectedYear - 1}`
        : `month=${selectedMonth - 1}&year=${selectedYear}`

      const [incomesData, expensesData, loansData, prevIncomesData, prevExpensesData] = await Promise.all([
        getJson(`/api/income?${period}`),
        getJson(`/api/expenses?${period}`),
        getJson('/api/loans'),
        getJson(`/api/income?${previous}`),
        getJson(`/api/expenses?${previous}`)
      ])

      const incomes = incomesData.incomes || []
      const expenses = expensesData.expenses || []
      const loans = loansData.loans || []

      const totalIncome = sumAmounts(incomes)
      const totalExpenses = sumAmounts(expenses)
      const balance = totalIncome - totalExpenses
      const totalLoansGiven = sumRemaining(loans, 'given')
      const totalLoansTaken = sumRemaining(loans, 'taken')
      const completedLoans = loans.filter(loan => loan.status === 'completed').length
      const overdueLoans = loans.filter(loan => describeDue(loan).overdue).length

      return {
        incomes,
        expenses,
        loans,
        totalIncome,
        totalExpenses,
        balance,
        prevIncome: sumAmounts(prevIncomesData.incomes || []),
        prevExpenses: sumAmounts(prevExpensesData.expenses || []),
        savingsRate: totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0,
        categories: getCategoryTotals(expenses),
        totalLoansGiven,
        totalLoansTaken,
        completedLoans,
        overdueLoans,
        activeLoans: loans.length - completedLoans - overdueLoans,
        // Balance plus money to receive, minus money to pay
        netPosition: balance + totalLoansGiven - totalLoansTaken
      }
    },
    enabled: !!user
  })

  const exportToCSV = () => {
    if (!reportData) return

    const csvData = [
      ['Type', `Amount (${currency})`, 'Description', 'Date', 'Status'],
      ...reportData.incomes.map(income => ['Income', income.amount, income.source, income.date, 'Completed']),
      ...reportData.expenses.map(expense => ['Expense', expense.amount, expense.categories?.name || 'Uncategorized', expense.date, 'Completed']),
      ...reportData.loans.map(loan => [
        loan.loan_type === 'given' ? 'Loan Given' : 'Loan Taken',
        loan.remaining_amount,
        `${loan.person_name} (Total: ${loan.total_amount})`,
        loan.start_date,
        loan.status
      ])
    ]

    const csv = Papa.unparse(csvData)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `budget-report-${selectedYear}-${selectedMonth}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const exportToExcel = () => {
    if (!reportData) return

    const wsData = [
      ['Type', `Amount (${currency})`, 'Description', 'Date', 'Status'],
      ...reportData.incomes.map(income => ['Income', income.amount, income.source, income.date, 'Completed']),
      ...reportData.expenses.map(expense => ['Expense', expense.amount, expense.categories?.name || 'Uncategorized', expense.date, 'Completed']),
      ...reportData.loans.map(loan => [
        loan.loan_type === 'given' ? 'Loan Given' : 'Loan Taken',
        loan.remaining_amount,
        `${loan.person_name} (Total: ${loan.total_amount})`,
        loan.start_date,
        loan.status
      ])
    ]

    const ws = XLSX.utils.aoa_to_sheet(wsData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Budget Report')

    XLSX.writeFile(wb, `budget-report-${selectedYear}-${selectedMonth}.xlsx`)
  }

  return (
    <AppShell>
      <PageHeader title="Reports" summary={`${getMonthName(selectedMonth - 1)} ${selectedYear}`}>
        <Button variant="outline" onClick={exportToCSV} disabled={!reportData}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </Button>
        <Button variant="outline" onClick={exportToExcel} disabled={!reportData}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Export Excel
        </Button>
        <Button variant="outline" disabled>Import (not available yet)</Button>
      </PageHeader>

      <div className="grid max-w-md grid-cols-2 gap-4">
        <Field id="month" label="Month">
          <Select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{getMonthName(i)}</option>
            ))}
          </Select>
        </Field>
        <Field id="year" label="Year">
          <Select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
            {Array.from({ length: 5 }, (_, i) => (
              <option key={i} value={thisMonth.year - i}>{thisMonth.year - i}</option>
            ))}
          </Select>
        </Field>
      </div>

      {isLoadingError ? (
        <LoadError what="report" onRetry={() => refetch()} retrying={isFetching} />
      ) : isPending ? (
        <ListSkeleton />
      ) : (
        <Report {...reportData} />
      )}
    </AppShell>
  )
}

function Report({
  totalIncome, totalExpenses, balance, prevIncome, prevExpenses, savingsRate, netPosition, categories,
  loans, totalLoansGiven, totalLoansTaken, activeLoans, overdueLoans, completedLoans
}) {
  const { formatCurrency } = useCurrency()
  const bar = (name, value) => ({ name, value, text: formatCurrency(value) })

  return (
    <>
      <Card>
        <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          <Figure label="Income" value={formatCurrency(totalIncome)} note={compare(totalIncome, prevIncome, 'No income last month')} />
          <Figure label="Expenses" value={formatCurrency(totalExpenses)} note={compare(totalExpenses, prevExpenses, 'No expenses last month')} />
          <Figure label="Balance" value={formatCurrency(balance)} note="Income minus expenses" bad={balance < 0} />
          <Figure label="Savings rate" value={`${savingsRate}%`} note="Of income kept" bad={savingsRate < 0} />
          <Figure label="Net position" value={formatCurrency(netPosition)} note="Balance with your loans counted" bad={netPosition < 0} />
        </dl>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Expenses by category</h2>
          {categories.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">No expenses in this month.</p>
          ) : (
            <BarList items={categories.map(({ name, value }) => ({
              name,
              value,
              text: `${formatCurrency(value)}, ${Math.round((value / totalExpenses) * 100)}%`
            }))} />
          )}
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Income and expenses</h2>
          {totalIncome > 0 || totalExpenses > 0 ? (
            <BarList items={[bar('Income', totalIncome), bar('Expenses', totalExpenses)]} />
          ) : (
            <p className="text-[15px] text-muted-foreground">Nothing added in this month.</p>
          )}
        </Card>
      </div>

      {loans.length > 0 && (
        <Card>
          <h2 className="text-lg font-semibold">Loans</h2>
          <p className="mb-5 text-[15px] text-muted-foreground">As they stand today, whichever month you pick.</p>
          <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
            {totalLoansGiven > 0 || totalLoansTaken > 0 ? (
              <BarList items={[bar('You are owed', totalLoansGiven), bar('You owe', totalLoansTaken)]} />
            ) : (
              <p className="text-[15px]">All loans are settled.</p>
            )}
            <dl className="grid grid-cols-3 gap-4">
              <Figure label="Active" value={activeLoans} />
              <Figure label="Overdue" value={overdueLoans} bad={overdueLoans > 0} />
              <Figure label="Settled" value={completedLoans} />
            </dl>
          </div>
        </Card>
      )}
    </>
  )
}

function Figure({ label, value, note, bad }) {
  return (
    <div>
      <dt className="text-[15px] text-muted-foreground">{label}</dt>
      <dd>
        <span className={cn('text-2xl font-semibold tracking-tight', bad && 'text-destructive')}>{value}</span>
        {note && <span className="mt-0.5 block text-sm text-muted-foreground">{note}</span>}
      </dd>
    </div>
  )
}
