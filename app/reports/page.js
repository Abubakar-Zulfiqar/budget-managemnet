'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import Navigation from '@/components/Navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Download, Upload, BarChart3, PieChart, TrendingUp } from 'lucide-react'
import { formatCurrency, getCurrentMonth } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'
import { PieChart as RechartsPieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import * as XLSX from 'xlsx'
import Papa from 'papaparse'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']

export default function ReportsPage() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth().month + 1)
  const [selectedYear, setSelectedYear] = useState(getCurrentMonth().year)
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [user, loading, router])

  const { data: reportData, isLoading } = useQuery({
    queryKey: ['reports', selectedYear, selectedMonth],
    queryFn: async () => {
      const [incomesRes, expensesRes, loansRes] = await Promise.all([
        fetchWithAuth(`/api/income?month=${selectedMonth}&year=${selectedYear}`),
        fetchWithAuth(`/api/expenses?month=${selectedMonth}&year=${selectedYear}`),
        fetchWithAuth('/api/loans')
      ])

      const [incomesData, expensesData, loansData] = await Promise.all([
        incomesRes.json(),
        expensesRes.json(),
        loansRes.json()
      ])

      const incomes = incomesData.incomes || []
      const expenses = expensesData.expenses || []
      const loans = loansData.loans || []

      // Calculate totals
      const totalIncome = incomes.reduce((sum, income) => sum + income.amount, 0)
      const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)
      const balance = totalIncome - totalExpenses

      // Group expenses by category
      const expensesByCategory = expenses.reduce((acc, expense) => {
        const category = expense.categories?.name || 'Uncategorized'
        if (!acc[category]) {
          acc[category] = 0
        }
        acc[category] += expense.amount
        return acc
      }, {})

      const categoryData = Object.entries(expensesByCategory).map(([name, value], index) => ({
        name,
        value,
        color: COLORS[index % COLORS.length]
      }))

      // Calculate loan statistics
      const totalLoansGiven = loans
        .filter(l => l.loan_type === 'given')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

      const totalLoansTaken = loans
        .filter(l => l.loan_type === 'taken')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

      const activeLoans = loans.filter(l => l.status === 'active')
      const completedLoans = loans.filter(l => l.status === 'completed')

      // Calculate net position: Balance + Money to Receive - Money to Pay
      const netPosition = balance + totalLoansGiven - totalLoansTaken

      return {
        totalIncome,
        totalExpenses,
        balance,
        incomes,
        expenses,
        categoryData,
        loans,
        totalLoansGiven,
        totalLoansTaken,
        activeLoans,
        completedLoans,
        netPosition
      }
    }
  })

  const exportToCSV = () => {
    if (!reportData) return

    const csvData = [
      ['Type', 'Amount', 'Description', 'Date', 'Status'],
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
      ['Type', 'Amount', 'Description', 'Date', 'Status'],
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

  const handleFileImport = (event) => {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const data = e.target.result

      if (file.name.endsWith('.csv')) {
        Papa.parse(data, {
          header: true,
          complete: (results) => {
            console.log('CSV Data:', results.data)
            // Here you would process and save the imported data
            alert('CSV import functionality will be implemented')
          }
        })
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const workbook = XLSX.read(data, { type: 'binary' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet)
        console.log('Excel Data:', jsonData)
        // Here you would process and save the imported data
        alert('Excel import functionality will be implemented')
      }
    }

    if (file.name.endsWith('.csv')) {
      reader.readAsText(file)
    } else {
      reader.readAsBinaryString(file)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!user) {
    return null // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="lg:pl-64 pt-16 lg:pt-0">
        <div className="p-4 lg:p-8">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Reports & Insights</h1>
                <p className="text-muted-foreground">Analyze your financial data</p>
              </div>
              <div className="flex space-x-2">
                <Button variant="outline" onClick={exportToCSV}>
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
                <Button variant="outline" onClick={exportToExcel}>
                  <Download className="mr-2 h-4 w-4" />
                  Export Excel
                </Button>
                <div>
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileImport}
                    className="hidden"
                    id="file-import"
                  />
                  <Button variant="outline" asChild>
                    <label htmlFor="file-import" className="cursor-pointer">
                      <Upload className="mr-2 h-4 w-4" />
                      Import
                    </label>
                  </Button>
                </div>
              </div>
            </div>

            {/* Month/Year Selector */}
            <Card>
              <CardHeader>
                <CardTitle>Select Period</CardTitle>
                <CardDescription>Choose the month and year for your report</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex space-x-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Month</label>
                    <Select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))}>
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {new Date(0, i).toLocaleString('default', { month: 'long' })}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Year</label>
                    <Select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
                      {Array.from({ length: 5 }, (_, i) => {
                        const year = new Date().getFullYear() - i
                        return (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        )
                      })}
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {isLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {[...Array(5)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <div className="h-4 bg-muted animate-pulse rounded w-24"></div>
                      <div className="h-4 w-4 bg-muted animate-pulse rounded"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-8 bg-muted animate-pulse rounded w-20 mb-2"></div>
                      <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <>
                {/* Summary Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                      <TrendingUp className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(reportData?.totalIncome || 0)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {selectedMonth}/{selectedYear}
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                      <BarChart3 className="h-4 w-4 text-red-600" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-red-600">
                        {formatCurrency(reportData?.totalExpenses || 0)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {selectedMonth}/{selectedYear}
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Balance</CardTitle>
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                      <div className={`text-2xl font-bold ${(reportData?.balance || 0) >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                        {formatCurrency(reportData?.balance || 0)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Income - Expenses
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-amber-200 dark:border-amber-900">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Net Position</CardTitle>
                      <TrendingUp className="h-4 w-4 text-amber-600" />
                    </CardHeader>
                    <CardContent>
                      <div className={`text-2xl font-bold ${(reportData?.netPosition || 0) >= 0 ? 'text-amber-600' : 'text-red-600'}`}>
                        {formatCurrency(reportData?.netPosition || 0)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Including loans
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Savings Rate</CardTitle>
                      <PieChart className="h-4 w-4 text-purple-600" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-purple-600">
                        {reportData?.totalIncome > 0
                          ? `${Math.round(((reportData?.balance || 0) / reportData.totalIncome) * 100)}%`
                          : '0%'
                        }
                      </div>
                      <p className="text-xs text-muted-foreground">
                        of income saved
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Charts */}
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Expenses by Category</CardTitle>
                      <CardDescription>Breakdown of your spending</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[300px]">
                        {reportData?.categoryData && reportData.categoryData.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <RechartsPieChart>
                              <Pie
                                data={reportData.categoryData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                              >
                                {reportData.categoryData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip
                                formatter={(value) => formatCurrency(value)}
                                contentStyle={{
                                  backgroundColor: 'hsl(var(--card))',
                                  border: '1px solid hsl(var(--border))',
                                  color: 'hsl(var(--card-foreground))'
                                }}
                              />
                            </RechartsPieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex items-center justify-center h-full text-muted-foreground">
                            <div className="text-center">
                              <p className="text-lg font-medium">No expenses data</p>
                              <p className="text-sm">Add some expenses to see the breakdown</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Income vs Expenses</CardTitle>
                      <CardDescription>Monthly comparison</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[300px]">
                        {(reportData?.totalIncome > 0 || reportData?.totalExpenses > 0) ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={[
                              { name: 'Income', value: reportData?.totalIncome || 0, fill: '#22c55e' },
                              { name: 'Expenses', value: reportData?.totalExpenses || 0, fill: '#ef4444' }
                            ]}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                              <XAxis dataKey="name" tick={{ fill: 'hsl(var(--foreground))' }} />
                              <YAxis tickFormatter={(value) => formatCurrency(value)} tick={{ fill: 'hsl(var(--foreground))' }} />
                              <Tooltip
                                formatter={(value) => formatCurrency(value)}
                                contentStyle={{
                                  backgroundColor: 'hsl(var(--card))',
                                  border: '1px solid hsl(var(--border))',
                                  color: 'hsl(var(--card-foreground))'
                                }}
                              />
                              <Bar dataKey="value" />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex items-center justify-center h-full text-muted-foreground">
                            <div className="text-center">
                              <p className="text-lg font-medium">No financial data</p>
                              <p className="text-sm">Add income and expenses to see the comparison</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Loans Summary Section */}
                {reportData?.loans && reportData.loans.length > 0 && (
                  <div className="mt-6">
                    <h2 className="text-2xl font-bold mb-4">Loan Management Summary</h2>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                      <Card className="border-green-200 dark:border-green-900">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Loans Given</CardTitle>
                          <TrendingUp className="h-4 w-4 text-green-600" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold text-green-600">
                            {formatCurrency(reportData?.totalLoansGiven || 0)}
                          </div>
                          <p className="text-xs text-muted-foreground">To receive</p>
                        </CardContent>
                      </Card>

                      <Card className="border-orange-200 dark:border-orange-900">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Loans Taken</CardTitle>
                          <TrendingUp className="h-4 w-4 text-orange-600" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold text-orange-600">
                            {formatCurrency(reportData?.totalLoansTaken || 0)}
                          </div>
                          <p className="text-xs text-muted-foreground">To pay back</p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
                          <BarChart3 className="h-4 w-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold text-blue-600">
                            {reportData?.activeLoans?.length || 0}
                          </div>
                          <p className="text-xs text-muted-foreground">In progress</p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Completed</CardTitle>
                          <PieChart className="h-4 w-4 text-purple-600" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold text-purple-600">
                            {reportData?.completedLoans?.length || 0}
                          </div>
                          <p className="text-xs text-muted-foreground">Settled</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Loans Chart */}
                    <Card className="mt-4">
                      <CardHeader>
                        <CardTitle>Loans Overview</CardTitle>
                        <CardDescription>Loans given vs taken (remaining amounts)</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="h-[300px]">
                          {(reportData?.totalLoansGiven > 0 || reportData?.totalLoansTaken > 0) ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={[
                                { name: 'Loans Given', value: reportData?.totalLoansGiven || 0, fill: '#22c55e' },
                                { name: 'Loans Taken', value: reportData?.totalLoansTaken || 0, fill: '#f97316' }
                              ]}>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                <XAxis dataKey="name" tick={{ fill: 'hsl(var(--foreground))' }} />
                                <YAxis tickFormatter={(value) => formatCurrency(value)} tick={{ fill: 'hsl(var(--foreground))' }} />
                                <Tooltip
                                  formatter={(value) => formatCurrency(value)}
                                  contentStyle={{
                                    backgroundColor: 'hsl(var(--card))',
                                    border: '1px solid hsl(var(--border))',
                                    color: 'hsl(var(--card-foreground))'
                                  }}
                                />
                                <Bar dataKey="value" />
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex items-center justify-center h-full text-muted-foreground">
                              <div className="text-center">
                                <p className="text-lg font-medium">All loans settled</p>
                                <p className="text-sm">Great job managing your loans!</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
