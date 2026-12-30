'use client'

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '@/contexts/AuthContext'
import AppShell from '@/components/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DatePickerComponent } from '@/components/ui/date-picker'
import { Plus } from 'lucide-react'
import { Dialog, DialogActions, ConfirmDialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { EmptyState, ListSkeleton, LoadError, PageHeader } from '@/components/ui/page'
import EntryList from '@/components/EntryList'
import { useCurrency } from '@/lib/use-currency'
import { plural } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'

const expenseSchema = yup.object({
  amount: yup.number().typeError('Enter an amount').positive('Amount must be positive').required('Amount is required'),
  categoryId: yup.string().required('Category is required'),
  note: yup.string(),
  date: yup.date().required('Date is required'),
})

export default function ExpensesPage() {
  const { currency, formatCurrency } = useCurrency()
  const [showForm, setShowForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const [deletingExpense, setDeletingExpense] = useState(null)
  const [showCreateCategory, setShowCreateCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [createdCategoryId, setCreatedCategoryId] = useState(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: expenses, isPending, isLoadingError, isFetching, refetch } = useQuery({
    queryKey: ['expenses'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/expenses')
      const data = await response.json()
      return data.expenses || []
    },
    enabled: !!user
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/categories')
      const data = await response.json()
      return data.categories || []
    },
    enabled: !!user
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
      closeForm()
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
      closeForm()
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
      setDeletingExpense(null)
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
      setCreatedCategoryId(data.category.id)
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

  // Select a newly created category once it is in the dropdown
  useEffect(() => {
    if (createdCategoryId && categories?.some(category => category.id === createdCategoryId)) {
      setValue('categoryId', createdCategoryId, { shouldValidate: true })
      setCreatedCategoryId(null)
    }
  }, [createdCategoryId, categories, setValue])

  // The date shown in the picker and the date in the form must always match
  const clearForm = () => {
    const today = new Date()
    setEditingExpense(null)
    setSelectedDate(today)
    reset({ amount: '', categoryId: '', note: '', date: today })
  }

  const closeForm = () => {
    setShowForm(false)
    setShowCreateCategory(false)
    setNewCategoryName('')
    clearForm()
  }

  const openNewForm = () => {
    clearForm()
    setShowForm(true)
  }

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
  }

  const handleDateChange = (date) => {
    setSelectedDate(date)
    setValue('date', date, { shouldValidate: true })
  }

  const totalExpenses = expenses?.reduce((sum, expense) => sum + expense.amount, 0) || 0

  const saving = addExpenseMutation.isPending || updateExpenseMutation.isPending

  const createCategory = () => {
    if (newCategoryName.trim() && !createCategoryMutation.isPending) {
      createCategoryMutation.mutate({ name: newCategoryName })
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Expenses"
        summary={expenses?.length > 0 && `${formatCurrency(totalExpenses)} spent in all, over ${plural(expenses.length, 'entry', 'entries')}. ${formatCurrency(totalExpenses / expenses.length)} on average.`}
      >
        <Button variant="highlight" onClick={openNewForm}>
          <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
          Add expense
        </Button>
      </PageHeader>

      {isLoadingError ? (
        <LoadError what="expenses" onRetry={() => refetch()} retrying={isFetching} />
      ) : isPending ? (
        <ListSkeleton />
      ) : expenses.length === 0 ? (
        <EmptyState title="No expenses yet" message="Add what you spend and it comes off your daily figure straight away.">
          <Button onClick={openNewForm}>Add expense</Button>
        </EmptyState>
      ) : (
        <EntryList
          entries={expenses.map(expense => ({
            ...expense,
            title: expense.categories?.name || 'Uncategorized',
            detail: expense.note
          }))}
          onEdit={handleEdit}
          onDelete={setDeletingExpense}
        />
      )}

      {showForm && (
        <Dialog title={editingExpense ? 'Edit expense' : 'Add expense'} onClose={closeForm}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Field id="amount" label={`Amount (${currency})`} error={errors.amount}>
              <Input type="number" inputMode="decimal" step="0.01" {...register('amount')} />
            </Field>

            <Field
              id="categoryId"
              label="Category"
              error={errors.categoryId}
              action={!showCreateCategory && (
                <Button type="button" variant="link" size="text" onClick={() => setShowCreateCategory(true)}>
                  New category
                </Button>
              )}
            >
              <Select {...register('categoryId')}>
                <option value="">Select category</option>
                {categories?.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </Select>
            </Field>

            {showCreateCategory && (
              <div className="space-y-3 rounded-control bg-muted p-4">
                <Field id="newCategoryName" label="New category name">
                  <Input
                    autoFocus
                    placeholder="Food, transport"
                    value={newCategoryName}
                    onChange={(event) => setNewCategoryName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        createCategory()
                      }
                    }}
                  />
                </Field>
                <div className="flex gap-2">
                  <Button type="button" onClick={createCategory} disabled={!newCategoryName.trim() || createCategoryMutation.isPending}>
                    {createCategoryMutation.isPending ? 'Creating...' : 'Create category'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setShowCreateCategory(false)
                      setNewCategoryName('')
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <Field id="note" label="Note (optional)">
              <Input placeholder="Lunch at a restaurant" {...register('note')} />
            </Field>
            <Field id="date" label="Date" error={errors.date}>
              <DatePickerComponent selected={selectedDate} onChange={handleDateChange} />
            </Field>

            <DialogActions>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingExpense ? 'Save changes' : 'Add expense'}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      {deletingExpense && (
        <ConfirmDialog
          title="Delete this expense?"
          message={`${deletingExpense.title}, ${formatCurrency(deletingExpense.amount)}. This cannot be undone.`}
          confirmLabel="Delete expense"
          pending={deleteExpenseMutation.isPending}
          onConfirm={() => deleteExpenseMutation.mutate(deletingExpense.id)}
          onClose={() => setDeletingExpense(null)}
        />
      )}
    </AppShell>
  )
}
