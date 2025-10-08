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
import { DatePickerComponent } from '@/components/ui/date-picker'
import { Plus, Edit, Trash2, TrendingDown, Sparkles } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'

const expenseSchema = yup.object({
  amount: yup.number().positive('Amount must be positive').required('Amount is required'),
  categoryId: yup.string().required('Category is required'),
  note: yup.string(),
  date: yup.date().required('Date is required'),
})

export default function ExpensesPage() {
  const [showForm, setShowForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const [aiSuggestion, setAiSuggestion] = useState(null)
  const [isCategorizingAI, setIsCategorizingAI] = useState(false)
  const [showCreateCategory, setShowCreateCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date())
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
      const response = await fetchWithAuth('/api/expenses')
      const data = await response.json()
      return data.expenses || []
    }
  })

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/categories')
      const data = await response.json()
      return data.categories || []
    }
  })

  const addExpenseMutation = useMutation({
    mutationFn: async (expenseData) => {
      const response = await fetchWithAuth('/api/expenses', {
        method: 'POST',
        body: JSON.stringify(expenseData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['expenses'])
      queryClient.invalidateQueries(['dashboard'])
      setShowForm(false)
      setAiSuggestion(null)
      reset()
    }
  })

  const updateExpenseMutation = useMutation({
    mutationFn: async ({ id, ...expenseData }) => {
      const response = await fetchWithAuth(`/api/expenses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(expenseData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['expenses'])
      queryClient.invalidateQueries(['dashboard'])
      setShowForm(false)
      setEditingExpense(null)
      setAiSuggestion(null)
      reset()
    }
  })

  const deleteExpenseMutation = useMutation({
    mutationFn: async (expenseId) => {
      const response = await fetchWithAuth(`/api/expenses/${expenseId}`, {
        method: 'DELETE'
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['expenses'])
      queryClient.invalidateQueries(['dashboard'])
    }
  })

  const createCategoryMutation = useMutation({
    mutationFn: async (categoryData) => {
      const response = await fetchWithAuth('/api/categories', {
        method: 'POST',
        body: JSON.stringify(categoryData)
      })
      return response.json()
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['categories'])
      setShowCreateCategory(false)
      setNewCategoryName('')
      // Auto-select the newly created category
      setValue('categoryId', data.category.id)
    }
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue
  } = useForm({
    resolver: yupResolver(expenseSchema),
    defaultValues: {
      date: new Date()
    }
  })

  const onSubmit = (data) => {
    if (editingExpense) {
      updateExpenseMutation.mutate({ id: editingExpense.id, ...data })
    } else {
      addExpenseMutation.mutate(data)
    }
  }

  const handleEdit = (expense) => {
    setEditingExpense(expense)
    setValue('amount', expense.amount)
    setValue('categoryId', expense.category_id || expense.categoryId)
    setValue('note', expense.note || '')
    const expenseDate = new Date(expense.date)
    setSelectedDate(expenseDate)
    setValue('date', expenseDate)
    setShowForm(true)
    setAiSuggestion(null)
  }

  const handleDateChange = (date) => {
    setSelectedDate(date)
    setValue('date', date, { shouldValidate: true })
  }

  const handleDelete = (expenseId) => {
    if (confirm('Are you sure you want to delete this expense?')) {
      deleteExpenseMutation.mutate(expenseId)
    }
  }

  const handleAISuggestCategory = async () => {
    const note = document.getElementById('note')?.value
    if (!note || note.trim() === '') {
      alert('Please enter a note/description first so AI can suggest a category')
      return
    }

    setIsCategorizingAI(true)
    setAiSuggestion(null)

    try {
      const categoryNames = categories?.map(cat => cat.name) || []
      const response = await fetch('/api/ai/categorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: note,
          categories: categoryNames.length > 0 ? categoryNames : undefined
        })
      })

      const data = await response.json()

      if (response.ok) {
        setAiSuggestion(data)
        // Auto-select the suggested category
        if (data.category && categories) {
          const matchedCategory = categories.find(
            cat => cat.name.toLowerCase() === data.category.toLowerCase()
          )
          if (matchedCategory) {
            setValue('categoryId', matchedCategory.id)
          }
        }
      } else if (data.loading) {
        alert('AI model is warming up. Please try again in a few seconds.')
      } else {
        alert('Failed to get AI suggestion: ' + (data.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error getting AI suggestion:', error)
      alert('Failed to get AI suggestion. Please try again.')
    } finally {
      setIsCategorizingAI(false)
    }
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
                        <div className="flex items-center justify-between">
                          <Label htmlFor="categoryId">Category</Label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowCreateCategory(true)}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Create Category
                          </Button>
                        </div>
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
                      <div className="flex gap-2">
                        <Input
                          id="note"
                          placeholder="Add a note about this expense (e.g., 'Lunch at restaurant')"
                          {...register('note')}
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleAISuggestCategory}
                          disabled={isCategorizingAI}
                          title="AI will suggest a category based on your note"
                        >
                          {isCategorizingAI ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-4 w-4 mr-2" />
                              AI
                            </>
                          )}
                        </Button>
                      </div>
                      {aiSuggestion && (
                        <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-3">
                          <p className="text-sm text-purple-900 dark:text-purple-100">
                            ✨ AI suggests: <strong>{aiSuggestion.category}</strong> ({(aiSuggestion.confidence * 100).toFixed(0)}% confident)
                          </p>
                          {aiSuggestion.suggestions && aiSuggestion.suggestions.length > 1 && (
                            <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                              Other options: {aiSuggestion.suggestions.slice(1).map(s => s.category).join(', ')}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="date">Date</Label>
                      <DatePickerComponent
                        selected={selectedDate}
                        onChange={handleDateChange}
                        placeholder="Select date"
                        className={errors.date ? 'border-destructive' : ''}
                      />
                      {errors.date && (
                        <p className="text-sm text-destructive">{errors.date.message}</p>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <Button type="submit" disabled={addExpenseMutation.isPending || updateExpenseMutation.isPending}>
                        {(addExpenseMutation.isPending || updateExpenseMutation.isPending) ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Saving...
                          </>
                        ) : (
                          editingExpense ? 'Update Expense' : 'Add Expense'
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setShowForm(false)
                          setEditingExpense(null)
                          setAiSuggestion(null)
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

            {/* Create Category Modal */}
            {showCreateCategory && (
              <Card>
                <CardHeader>
                  <CardTitle>Create New Category</CardTitle>
                  <CardDescription>
                    Add a new expense category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="newCategoryName">Category Name</Label>
                      <Input
                        id="newCategoryName"
                        placeholder="e.g., Food, Transport, Entertainment"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                      />
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        onClick={() => createCategoryMutation.mutate({ name: newCategoryName })}
                        disabled={!newCategoryName.trim() || createCategoryMutation.isPending}
                      >
                        {createCategoryMutation.isPending ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Creating...
                          </>
                        ) : (
                          'Create Category'
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowCreateCategory(false)
                          setNewCategoryName('')
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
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
                            title="Edit expense"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(expense.id)}
                            className="text-destructive hover:text-destructive"
                            title="Delete expense"
                          >
                            <Trash2 className="h-4 w-4" />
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
