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
import { Plus, Edit, Trash2, DollarSign } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'
import { DatePickerComponent } from '@/components/ui/date-picker'

const incomeSchema = yup.object({
  amount: yup.number().positive('Amount must be positive').required('Amount is required'),
  source: yup.string().required('Source is required'),
  date: yup.date().required('Date is required'),
})

export default function IncomePage() {
  const [showForm, setShowForm] = useState(false)
  const [editingIncome, setEditingIncome] = useState(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const { user, loading } = useAuth()
  const router = useRouter()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [user, loading, router])

  const { data: incomes, isLoading } = useQuery({
    queryKey: ['incomes'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/income')
      const data = await response.json()
      return data.incomes || []
    }
  })

  const addIncomeMutation = useMutation({
    mutationFn: async (incomeData) => {
      const response = await fetchWithAuth('/api/income', {
        method: 'POST',
        body: JSON.stringify(incomeData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['incomes'])
      queryClient.invalidateQueries(['dashboard'])
      closeForm()
    }
  })

  const updateIncomeMutation = useMutation({
    mutationFn: async ({ id, ...incomeData }) => {
      const response = await fetchWithAuth(`/api/income/${id}`, {
        method: 'PUT',
        body: JSON.stringify(incomeData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['incomes'])
      queryClient.invalidateQueries(['dashboard'])
      closeForm()
    }
  })

  const deleteIncomeMutation = useMutation({
    mutationFn: async (incomeId) => {
      const response = await fetchWithAuth(`/api/income/${incomeId}`, {
        method: 'DELETE'
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['incomes'])
      queryClient.invalidateQueries(['dashboard'])
    }
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue
  } = useForm({
    resolver: yupResolver(incomeSchema),
    defaultValues: {
      date: new Date()
    }
  })

  // The date shown in the picker and the date in the form must always match
  const clearForm = () => {
    const today = new Date()
    setEditingIncome(null)
    setSelectedDate(today)
    reset({ amount: '', source: '', date: today })
  }

  const closeForm = () => {
    setShowForm(false)
    clearForm()
  }

  const openNewForm = () => {
    clearForm()
    setShowForm(true)
  }

  const onSubmit = (data) => {
    if (editingIncome) {
      updateIncomeMutation.mutate({ id: editingIncome.id, ...data })
    } else {
      addIncomeMutation.mutate(data)
    }
  }

  const handleEdit = (income) => {
    setEditingIncome(income)
    setValue('amount', income.amount)
    setValue('source', income.source)
    const incomeDate = new Date(income.date)
    setSelectedDate(incomeDate)
    setValue('date', incomeDate)
    setShowForm(true)
  }

  const handleDateChange = (date) => {
    setSelectedDate(date)
    setValue('date', date, { shouldValidate: true })
  }

  const handleDelete = (incomeId) => {
    if (confirm('Are you sure you want to delete this income?')) {
      deleteIncomeMutation.mutate(incomeId)
    }
  }

  const totalIncome = incomes?.reduce((sum, income) => sum + income.amount, 0) || 0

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
                <h1 className="text-3xl font-bold tracking-tight">Income</h1>
                <p className="text-muted-foreground">Manage your income sources</p>
              </div>
              <Button onClick={openNewForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Income
              </Button>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                  <DollarSign className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(totalIncome)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    All time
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
                    {incomes?.length || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Total entries
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average</CardTitle>
                  <DollarSign className="h-4 w-4 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">
                    {formatCurrency(incomes?.length ? totalIncome / incomes.length : 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Per transaction
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Add Income Form */}
            {showForm && (
              <Card>
                <CardHeader>
                  <CardTitle>{editingIncome ? 'Edit Income' : 'Add New Income'}</CardTitle>
                  <CardDescription>
                    {editingIncome ? 'Update income details' : 'Enter your income information'}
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
                        <Label htmlFor="source">Source</Label>
                        <Input
                          id="source"
                          placeholder="e.g., Salary, Freelance"
                          {...register('source')}
                          className={errors.source ? 'border-destructive' : ''}
                        />
                        {errors.source && (
                          <p className="text-sm text-destructive">{errors.source.message}</p>
                        )}
                      </div>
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
                      <Button type="submit" disabled={addIncomeMutation.isPending || updateIncomeMutation.isPending}>
                        {(addIncomeMutation.isPending || updateIncomeMutation.isPending) ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Saving...
                          </>
                        ) : (
                          editingIncome ? 'Update Income' : 'Add Income'
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          closeForm()
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Income List */}
            <Card>
              <CardHeader>
                <CardTitle>Income History</CardTitle>
                <CardDescription>All your income transactions</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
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
                ) : incomes?.length === 0 ? (
                  <div className="text-center py-8">
                    <DollarSign className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-2 text-sm font-medium text-foreground">No income recorded</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Get started by adding your first income.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {incomes?.map((income) => (
                      <div key={income.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                            <DollarSign className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium">{income.source}</p>
                            <p className="text-sm text-muted-foreground">
                              {formatDate(income.date)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-lg font-semibold text-green-600">
                            {formatCurrency(income.amount)}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(income)}
                            title="Edit income"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(income.id)}
                            className="text-destructive hover:text-destructive"
                            title="Delete income"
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
