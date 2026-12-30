'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '@/contexts/AuthContext'
import AppShell from '@/components/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus } from 'lucide-react'
import { Dialog, DialogActions, ConfirmDialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { EmptyState, ListSkeleton, LoadError, PageHeader } from '@/components/ui/page'
import EntryList from '@/components/EntryList'
import { useCurrency } from '@/lib/use-currency'
import { plural } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'
import { DatePickerComponent } from '@/components/ui/date-picker'

const incomeSchema = yup.object({
  amount: yup.number().typeError('Enter an amount').positive('Amount must be positive').required('Amount is required'),
  source: yup.string().required('Source is required'),
  date: yup.date().required('Date is required'),
})

export default function IncomePage() {
  const { currency, formatCurrency } = useCurrency()
  const [showForm, setShowForm] = useState(false)
  const [editingIncome, setEditingIncome] = useState(null)
  const [deletingIncome, setDeletingIncome] = useState(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: incomes, isPending, isLoadingError, isFetching, refetch } = useQuery({
    queryKey: ['incomes'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/income')
      const data = await response.json()
      return data.incomes || []
    },
    enabled: !!user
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
      setDeletingIncome(null)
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

  const totalIncome = incomes?.reduce((sum, income) => sum + income.amount, 0) || 0

  const saving = addIncomeMutation.isPending || updateIncomeMutation.isPending

  return (
    <AppShell>
      <PageHeader
        title="Income"
        summary={incomes?.length > 0 && `${formatCurrency(totalIncome)} received in all, from ${plural(incomes.length, 'entry', 'entries')}`}
      >
        <Button variant="highlight" onClick={openNewForm}>
          <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
          Add income
        </Button>
      </PageHeader>

      {isLoadingError ? (
        <LoadError what="income" onRetry={() => refetch()} retrying={isFetching} />
      ) : isPending ? (
        <ListSkeleton />
      ) : incomes.length === 0 ? (
        <EmptyState title="No income yet" message="Add your salary or any other money that came in. Your daily figure starts from it.">
          <Button onClick={openNewForm}>Add income</Button>
        </EmptyState>
      ) : (
        <EntryList
          entries={incomes.map(income => ({ ...income, title: income.source }))}
          positive
          onEdit={handleEdit}
          onDelete={setDeletingIncome}
        />
      )}

      {showForm && (
        <Dialog title={editingIncome ? 'Edit income' : 'Add income'} onClose={closeForm}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Field id="amount" label={`Amount (${currency})`} error={errors.amount}>
              <Input type="number" inputMode="decimal" step="0.01" {...register('amount')} />
            </Field>
            <Field id="source" label="Source" error={errors.source}>
              <Input placeholder="Salary, freelance work" {...register('source')} />
            </Field>
            <Field id="date" label="Date" error={errors.date}>
              <DatePickerComponent selected={selectedDate} onChange={handleDateChange} />
            </Field>
            <DialogActions>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingIncome ? 'Save changes' : 'Add income'}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      {deletingIncome && (
        <ConfirmDialog
          title="Delete this income?"
          message={`${deletingIncome.source}, ${formatCurrency(deletingIncome.amount)}. This cannot be undone.`}
          confirmLabel="Delete income"
          pending={deleteIncomeMutation.isPending}
          onConfirm={() => deleteIncomeMutation.mutate(deletingIncome.id)}
          onClose={() => setDeletingIncome(null)}
        />
      )}
    </AppShell>
  )
}
