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
import { DatePickerComponent } from '@/components/ui/date-picker'
import { Plus, Target, TrendingUp, Calendar, Edit, Trash2 } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'

const savingsSchema = yup.object({
  goalName: yup.string().required('Goal name is required'),
  target: yup.number().positive('Target must be positive').required('Target amount is required'),
  current: yup.number().min(0, 'Current amount cannot be negative').required('Current amount is required'),
  deadline: yup.date().required('Deadline is required'),
})

export default function SavingsPage() {
  const [showForm, setShowForm] = useState(false)
  const [editingSavings, setEditingSavings] = useState(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const { user, loading } = useAuth()
  const router = useRouter()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [user, loading, router])

  const { data: savings, isLoading } = useQuery({
    queryKey: ['savings'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/savings')
      const data = await response.json()
      return data.savings || []
    }
  })

  const addSavingsMutation = useMutation({
    mutationFn: async (savingsData) => {
      const response = await fetchWithAuth('/api/savings', {
        method: 'POST',
        body: JSON.stringify(savingsData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['savings'])
      closeForm()
    }
  })

  const updateSavingsMutation = useMutation({
    mutationFn: async ({ id, ...savingsData }) => {
      const response = await fetchWithAuth(`/api/savings/${id}`, {
        method: 'PUT',
        body: JSON.stringify(savingsData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['savings'])
      closeForm()
    }
  })

  const deleteSavingsMutation = useMutation({
    mutationFn: async (savingsId) => {
      const response = await fetchWithAuth(`/api/savings/${savingsId}`, {
        method: 'DELETE'
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['savings'])
    }
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue
  } = useForm({
    resolver: yupResolver(savingsSchema),
    defaultValues: {
      deadline: new Date()
    }
  })

  // The date shown in the picker and the date in the form must always match
  const clearForm = () => {
    const today = new Date()
    setEditingSavings(null)
    setSelectedDate(today)
    reset({ goalName: '', target: '', current: '', deadline: today })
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
    if (editingSavings) {
      updateSavingsMutation.mutate({ id: editingSavings.id, ...data })
    } else {
      addSavingsMutation.mutate(data)
    }
  }

  const handleEdit = (savings) => {
    setEditingSavings(savings)
    setValue('goalName', savings.goal_name)
    setValue('target', savings.target)
    setValue('current', savings.current)
    const savingsDate = new Date(savings.deadline)
    setSelectedDate(savingsDate)
    setValue('deadline', savingsDate)
    setShowForm(true)
  }

  const handleDelete = (savingsId) => {
    if (confirm('Are you sure you want to delete this savings goal?')) {
      deleteSavingsMutation.mutate(savingsId)
    }
  }

  const getProgressPercentage = (current, target) => {
    return Math.min((current / target) * 100, 100)
  }

  const getDaysRemaining = (deadline) => {
    const today = new Date()
    const deadlineDate = new Date(deadline)
    const diffTime = deadlineDate - today
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const totalTarget = savings?.reduce((sum, saving) => sum + saving.target, 0) || 0
  const totalCurrent = savings?.reduce((sum, saving) => sum + saving.current, 0) || 0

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
                <h1 className="text-3xl font-bold tracking-tight">Savings Goals</h1>
                <p className="text-muted-foreground">Track your financial goals</p>
              </div>
              <Button onClick={openNewForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Goal
              </Button>
            </div>

            {/* Summary Stats */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Goals</CardTitle>
                  <Target className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {savings?.length || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Active goals
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Target</CardTitle>
                  <TrendingUp className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(totalTarget)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Goal amount
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Saved</CardTitle>
                  <Target className="h-4 w-4 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">
                    {formatCurrency(totalCurrent)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {totalTarget > 0 ? `${Math.round((totalCurrent / totalTarget) * 100)}%` : '0%'} complete
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Add/Edit Savings Form */}
            {showForm && (
              <Card>
                <CardHeader>
                  <CardTitle>{editingSavings ? 'Edit Savings Goal' : 'Add New Savings Goal'}</CardTitle>
                  <CardDescription>
                    {editingSavings ? 'Update your savings goal' : 'Set a new financial target'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="goalName">Goal Name</Label>
                      <Input
                        id="goalName"
                        placeholder="e.g., Emergency Fund, Vacation, Car"
                        {...register('goalName')}
                        className={errors.goalName ? 'border-destructive' : ''}
                      />
                      {errors.goalName && (
                        <p className="text-sm text-destructive">{errors.goalName.message}</p>
                      )}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="target">Target Amount (PKR)</Label>
                        <Input
                          id="target"
                          type="number"
                          step="0.01"
                          placeholder="Enter target amount"
                          {...register('target')}
                          className={errors.target ? 'border-destructive' : ''}
                        />
                        {errors.target && (
                          <p className="text-sm text-destructive">{errors.target.message}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="current">Current Amount (PKR)</Label>
                        <Input
                          id="current"
                          type="number"
                          step="0.01"
                          placeholder="Enter current amount"
                          {...register('current')}
                          className={errors.current ? 'border-destructive' : ''}
                        />
                        {errors.current && (
                          <p className="text-sm text-destructive">{errors.current.message}</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="deadline">Target Date</Label>
                      <DatePickerComponent
                        selected={selectedDate}
                        onChange={(date) => {
                          setSelectedDate(date)
                          setValue('deadline', date, { shouldValidate: true })
                        }}
                        placeholder="Select target date"
                        className={errors.deadline ? 'border-destructive' : ''}
                      />
                      {errors.deadline && (
                        <p className="text-sm text-destructive">{errors.deadline.message}</p>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <Button type="submit" disabled={addSavingsMutation.isPending || updateSavingsMutation.isPending}>
                        {addSavingsMutation.isPending || updateSavingsMutation.isPending
                          ? 'Saving...'
                          : editingSavings ? 'Update Goal' : 'Add Goal'
                        }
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

            {/* Savings Goals List */}
            <Card>
              <CardHeader>
                <CardTitle>Your Savings Goals</CardTitle>
                <CardDescription>Track your progress towards financial targets</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="p-4 border rounded-lg">
                        <div className="space-y-2">
                          <div className="h-4 bg-muted animate-pulse rounded w-1/3"></div>
                          <div className="h-3 bg-muted animate-pulse rounded w-1/2"></div>
                          <div className="h-2 bg-muted animate-pulse rounded w-full"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : savings?.length === 0 ? (
                  <div className="text-center py-8">
                    <Target className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-2 text-sm font-medium text-foreground">No savings goals</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Get started by setting your first financial goal.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {savings?.map((saving) => {
                      const progress = getProgressPercentage(saving.current, saving.target)
                      const daysRemaining = getDaysRemaining(saving.deadline)
                      const isOverdue = daysRemaining < 0

                      return (
                        <div key={saving.id} className="p-4 border rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <h3 className="font-medium">{saving.goal_name}</h3>
                              <p className="text-sm text-muted-foreground">
                                Target: {formatCurrency(saving.target)} •
                                Current: {formatCurrency(saving.current)}
                              </p>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEdit(saving)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDelete(saving.id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>{Math.round(progress)}% complete</span>
                              <span className={isOverdue ? 'text-destructive' : 'text-muted-foreground'}>
                                {isOverdue
                                  ? `${Math.abs(daysRemaining)} days overdue`
                                  : `${daysRemaining} days remaining`
                                }
                              </span>
                            </div>

                            <div className="w-full bg-muted rounded-full h-2">
                              <div
                                className={`h-2 rounded-full transition-all ${progress >= 100 ? 'bg-green-500' : 'bg-primary'
                                  }`}
                                style={{ width: `${progress}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>{formatCurrency(saving.current)} saved</span>
                              <span>{formatCurrency(Math.max(saving.target - saving.current, 0))} to go</span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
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
