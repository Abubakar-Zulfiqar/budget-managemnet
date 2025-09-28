'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '@/contexts/AuthContext'
import Navigation from '@/components/Navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Plus, Edit, Trash2, TrendingDown } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'

const expenseSchema = yup.object({
  amount: yup.number().positive('Amount must be positive').required('Amount is required'),
  categoryId: yup.string().required('Category is required'),
  note: yup.string(),
  date: yup.date().required('Date is required'),
})

export default function ExpensesPage() {
  const [showForm, setShowForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const { user, loading } = useAuth()
  const router = useRouter()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [user, loading, router])

  const { data: expenses, isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: async () => {
      const response = await fetch('/api/expenses')
      const data = await response.json()
      return data.expenses || []
    }
  })

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await fetch('/api/categories')
      const data = await response.json()
      return data.categories || []
    }
  })

  const addExpenseMutation = useMutation({
    mutationFn: async (expenseData) => {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expenseData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['expenses'])
      setShowForm(false)
      reset()
    }
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue
  } = useForm({
    resolver: yupResolver(expenseSchema)
  })

  const onSubmit = (data) => {
    addExpenseMutation.mutate(data)
  }

  const handleEdit = (expense) => {
    setEditingExpense(expense)
    setValue('amount', expense.amount)
    setValue('categoryId', expense.categoryId)
    setValue('note', expense.note || '')
    setValue('date', expense.date.split('T')[0])
    setShowForm(true)
  }

  const totalExpenses = expenses?.reduce((sum, expense) => sum + expense.amount, 0) || 0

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
                <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
                <p className="text-muted-foreground">Track your spending</p>
              </div>
              <Button onClick={() => setShowForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Expense
              </Button>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                  <TrendingDown className="h-4 w-4 text-red-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(totalExpenses)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This month
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Transactions</CardTitle>
                  <Edit className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {expenses?.length || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Total entries
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average</CardTitle>
                  <TrendingDown className="h-4 w-4 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">
                    {formatCurrency(expenses?.length ? totalExpenses / expenses.length : 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Per transaction
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Add Expense Form */}
            {showForm && (
              <Card>
                <CardHeader>
                  <CardTitle>{editingExpense ? 'Edit Expense' : 'Add New Expense'}</CardTitle>
                  <CardDescription>
                    {editingExpense ? 'Update expense details' : 'Enter your expense information'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="amount">Amount (PKR)</Label>
                        <Input
                          id="amount"
                          type="number"
                          step="0.01"
                          placeholder="Enter amount"
                          {...register('amount')}
                          className={errors.amount ? 'border-destructive' : ''}
                        />
                        {errors.amount && (
                          <p className="text-sm text-destructive">{errors.amount.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="categoryId">Category</Label>
                        <Select
                          id="categoryId"
                          {...register('categoryId')}
                          className={errors.categoryId ? 'border-destructive' : ''}
                        >
                          <option value="">Select category</option>
                          {categories?.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </Select>
                        {errors.categoryId && (
                          <p className="text-sm text-destructive">{errors.categoryId.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="note">Note (Optional)</Label>
                      <Input
                        id="note"
                        placeholder="Add a note about this expense"
                        {...register('note')}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>
                      <Input
                        id="date"
                        type="date"
                        {...register('date')}
                        className={errors.date ? 'border-destructive' : ''}
                      />
                      {errors.date && (
                        <p className="text-sm text-destructive">{errors.date.message}</p>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <Button type="submit" disabled={addExpenseMutation.isPending}>
                        {addExpenseMutation.isPending ? 'Saving...' : editingExpense ? 'Update' : 'Add Expense'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setShowForm(false)
                          setEditingExpense(null)
                          reset()
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Expenses List */}
            <Card>
              <CardHeader>
                <CardTitle>Expense History</CardTitle>
                <CardDescription>All your expense transactions</CardDescription>
              </CardHeader>
              <CardContent>
                {expensesLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                        <div className="h-10 w-10 bg-muted animate-pulse rounded-full"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted animate-pulse rounded w-1/4"></div>
                          <div className="h-3 bg-muted animate-pulse rounded w-1/2"></div>
                        </div>
                        <div className="h-6 bg-muted animate-pulse rounded w-20"></div>
                      </div>
                    ))}
                  </div>
                ) : expenses?.length === 0 ? (
                  <div className="text-center py-8">
                    <TrendingDown className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-2 text-sm font-medium text-foreground">No expenses recorded</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Get started by adding your first expense.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {expenses?.map((expense) => (
                      <div key={expense.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-red-100 text-red-600 rounded-full flex items-center justify-center">
                            <TrendingDown className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium">{expense.category?.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {formatDate(expense.date)}
                              {expense.note && ` • ${expense.note}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-lg font-semibold text-red-600">
                            {formatCurrency(expense.amount)}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(expense)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
