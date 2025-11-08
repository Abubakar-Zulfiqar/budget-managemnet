'use client'

import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DollarSign, TrendingDown, TrendingUp, Target, Plus, HandCoins } from 'lucide-react'
import { formatCurrency, getCurrentMonth } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import AIInsights from '@/components/AIInsights'
import QuickAddTransaction from '@/components/QuickAddTransaction'
import { fetchWithAuth } from '@/lib/api-utils'


const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D']

export default function Dashboard() {
  const [currentMonth, setCurrentMonth] = useState(getCurrentMonth())
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const { user } = useAuth()

  // Fetch real data from APIs
  const { data: dashboardData, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['dashboard', currentMonth.year, currentMonth.month],
    queryFn: async () => {
      // Calculate previous month
      const prevMonth = currentMonth.month === 0 ? 11 : currentMonth.month - 1
      const prevYear = currentMonth.month === 0 ? currentMonth.year - 1 : currentMonth.year

      // Fetch current month and previous month data
      const [incomesRes, expensesRes, savingsRes, loansRes, prevIncomesRes, prevExpensesRes] = await Promise.all([
        fetchWithAuth(`/api/income?month=${currentMonth.month + 1}&year=${currentMonth.year}`),
        fetchWithAuth(`/api/expenses?month=${currentMonth.month + 1}&year=${currentMonth.year}`),
        fetchWithAuth('/api/savings'),
        fetchWithAuth('/api/loans'),
        fetchWithAuth(`/api/income?month=${prevMonth + 1}&year=${prevYear}`),
        fetchWithAuth(`/api/expenses?month=${prevMonth + 1}&year=${prevYear}`)
      ])

      const [incomesData, expensesData, savingsData, loansData, prevIncomesData, prevExpensesData] = await Promise.all([
        incomesRes.json(),
        expensesRes.json(),
        savingsRes.json(),
        loansRes.json(),
        prevIncomesRes.json(),
        prevExpensesRes.json()
      ])

      const incomes = incomesData.incomes || []
      const expenses = expensesData.expenses || []
      const savings = savingsData.savings || []
      const loans = loansData.loans || []
      const prevIncomes = prevIncomesData.incomes || []
      const prevExpenses = prevExpensesData.expenses || []

      // Calculate totals
      const totalIncome = incomes.reduce((sum, income) => sum + income.amount, 0)
      const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)
      const remainingBalance = totalIncome - totalExpenses

      // Calculate previous month totals
      const prevTotalIncome = prevIncomes.reduce((sum, income) => sum + income.amount, 0)
      const prevTotalExpenses = prevExpenses.reduce((sum, expense) => sum + expense.amount, 0)

      // Calculate percentage changes
      const incomeChange = prevTotalIncome > 0 ? ((totalIncome - prevTotalIncome) / prevTotalIncome) * 100 : 0
      const expenseChange = prevTotalExpenses > 0 ? ((totalExpenses - prevTotalExpenses) / prevTotalExpenses) * 100 : 0

      // Group expenses by category
      const expensesByCategory = expenses.reduce((acc, expense) => {
        const categoryName = expense.categories?.name || 'Uncategorized'
        if (!acc[categoryName]) {
          acc[categoryName] = 0
        }
        acc[categoryName] += expense.amount
        return acc
      }, {})

      const categoryData = Object.entries(expensesByCategory).map(([name, value], index) => ({
        name,
        value,
        color: COLORS[index % COLORS.length]
      }))

      // Calculate savings rate
      const totalSavings = savings.reduce((sum, saving) => sum + saving.current, 0)
      const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0

      // Create recent transactions (combine incomes and expenses)
      const recentTransactions = [
        ...incomes.slice(0, 5).map(income => ({
          id: income.id,
          type: 'income',
          amount: income.amount,
          description: income.source,
          date: income.date
        })),
        ...expenses.slice(0, 5).map(expense => ({
          id: expense.id,
          type: 'expense',
          amount: expense.amount,
          description: expense.categories?.name || 'Expense',
          date: expense.date
        }))
      ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8)

      // Calculate loan statistics
      const totalLoansGiven = loans
        .filter(l => l.loan_type === 'given')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

      const totalLoansTaken = loans
        .filter(l => l.loan_type === 'taken')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

      // Calculate net position: Balance + Money to Receive - Money to Pay
      const netPosition = remainingBalance + totalLoansGiven - totalLoansTaken

      return {
        totalIncome,
        totalExpenses,
        remainingBalance,
        expensesByCategory: categoryData,
        savingsRate,
        recentTransactions,
        expenses,
        incomes,
        incomeChange,
        expenseChange,
        totalLoansGiven,
        totalLoansTaken,
        netPosition,
        loans
      }
    },
    refetchOnWindowFocus: true,
    staleTime: 30000 // 30 seconds
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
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
      </div>
    )
  }

  const { totalIncome, totalExpenses, remainingBalance, expensesByCategory, savingsRate, recentTransactions, expenses, incomes, incomeChange, expenseChange, totalLoansGiven, totalLoansTaken, netPosition } = dashboardData

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's your financial overview for {currentMonth.monthName} {currentMonth.year}.
          </p>
        </div>
        <Button onClick={() => setShowQuickAdd(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Transaction
        </Button>
      </div>

      {/* Quick Add Transaction Modal */}
      {showQuickAdd && (
        <QuickAddTransaction onClose={() => setShowQuickAdd(false)} />
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Income</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {isFetching ? (
              <div className="space-y-2">
                <div className="h-8 bg-muted animate-pulse rounded w-24"></div>
                <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</div>
                <p className="text-xs text-muted-foreground">
                  {incomeChange > 0 ? '+' : ''}{Math.round(incomeChange)}% from last month
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            {isFetching ? (
              <div className="space-y-2">
                <div className="h-8 bg-muted animate-pulse rounded w-24"></div>
                <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</div>
                <p className="text-xs text-muted-foreground">
                  {expenseChange > 0 ? '+' : ''}{Math.round(expenseChange)}% from last month
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Remaining Balance</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {isFetching ? (
              <div className="space-y-2">
                <div className="h-8 bg-muted animate-pulse rounded w-24"></div>
                <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">{formatCurrency(remainingBalance)}</div>
                <p className="text-xs text-muted-foreground">
                  Income - Expenses
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-200 dark:border-amber-900">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Position</CardTitle>
            <Target className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            {isFetching ? (
              <div className="space-y-2">
                <div className="h-8 bg-muted animate-pulse rounded w-24"></div>
                <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
              </div>
            ) : (
              <>
                <div className={`text-2xl font-bold ${netPosition >= 0 ? 'text-amber-600' : 'text-red-600'}`}>
                  {formatCurrency(netPosition)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Including loans
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Savings Rate</CardTitle>
            <Target className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            {isFetching ? (
              <div className="space-y-2">
                <div className="h-8 bg-muted animate-pulse rounded w-24"></div>
                <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold text-purple-600">{savingsRate}%</div>
                <p className="text-xs text-muted-foreground">
                  of income saved
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Loans Summary Cards */}
      {(isFetching || totalLoansGiven > 0 || totalLoansTaken > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {(isFetching || totalLoansGiven > 0) && (
            <Card className="border-green-200 dark:border-green-900">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Loans Given</CardTitle>
                <HandCoins className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                {isFetching ? (
                  <div className="space-y-2">
                    <div className="h-8 bg-muted animate-pulse rounded w-24"></div>
                    <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
                  </div>
                ) : (
                  <>
                    <div className="text-2xl font-bold text-green-600">{formatCurrency(totalLoansGiven)}</div>
                    <p className="text-xs text-muted-foreground">
                      Amount to receive back
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {(isFetching || totalLoansTaken > 0) && (
            <Card className="border-orange-200 dark:border-orange-900">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Loans Taken</CardTitle>
                <HandCoins className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                {isFetching ? (
                  <div className="space-y-2">
                    <div className="h-8 bg-muted animate-pulse rounded w-24"></div>
                    <div className="h-3 bg-muted animate-pulse rounded w-32"></div>
                  </div>
                ) : (
                  <>
                    <div className="text-2xl font-bold text-orange-600">{formatCurrency(totalLoansTaken)}</div>
                    <p className="text-xs text-muted-foreground">
                      Amount to pay back
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* AI Insights */}
      <AIInsights expenses={expenses} income={incomes} />

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Expenses by Category</CardTitle>
            <CardDescription>Breakdown of your spending this month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {expensesByCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expensesByCategory}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {expensesByCategory.map((entry, index) => (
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
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <p className="text-lg font-medium">No expenses yet</p>
                    <p className="text-sm">Add some expenses to see the breakdown</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Stats</CardTitle>
            <CardDescription>Your financial overview</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Total Transactions</span>
                <span className="text-lg font-bold">{recentTransactions.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Categories Used</span>
                <span className="text-lg font-bold">{expensesByCategory.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Average Expense</span>
                <span className="text-lg font-bold">
                  {expensesByCategory.length > 0
                    ? `Rs ${Math.round(totalExpenses / expensesByCategory.length).toLocaleString()}`
                    : 'Rs 0'
                  }
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Savings Rate</span>
                <span className="text-lg font-bold text-purple-600">{savingsRate}%</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Your latest income and expenses</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentTransactions.length > 0 ? recentTransactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${transaction.type === 'income'
                    ? 'bg-green-100 text-green-600'
                    : 'bg-red-100 text-red-600'
                    }`}>
                    {transaction.type === 'income' ? (
                      <TrendingUp className="h-4 w-4" />
                    ) : (
                      <TrendingDown className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{transaction.description}</p>
                    <p className="text-sm text-muted-foreground">{new Date(transaction.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className={`font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                  }`}>
                  {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-lg font-medium">No transactions yet</p>
                <p className="text-sm">Add some income or expenses to see them here</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
