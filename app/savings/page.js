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
import { DatePickerComponent } from '@/components/ui/date-picker'
import { Plus } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Dialog, DialogActions, ConfirmDialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { EmptyState, ListSkeleton, LoadError, PageHeader, ProgressBar } from '@/components/ui/page'
import { RowActions } from '@/components/EntryList'
import { dayNumber } from '@/lib/daily'
import { useCurrency } from '@/lib/use-currency'
import { cn, formatDate, plural } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'

const savingsSchema = yup.object({
  goalName: yup.string().required('Goal name is required'),
  target: yup.number().typeError('Enter an amount').positive('Target must be positive').required('Target amount is required'),
  current: yup.number().typeError('Enter a number').min(0, 'Current amount cannot be negative').required('Current amount is required'),
  deadline: yup.date().required('Deadline is required'),
})

export default function SavingsPage() {
  const { currency, formatCurrency } = useCurrency()
  const [showForm, setShowForm] = useState(false)
  const [editingSavings, setEditingSavings] = useState(null)
  const [deletingSavings, setDeletingSavings] = useState(null)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: savings, isPending, isLoadingError, isFetching, refetch } = useQuery({
    queryKey: ['savings'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/savings')
      const data = await response.json()
      return data.savings || []
    },
    enabled: !!user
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
      setDeletingSavings(null)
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

  const totalTarget = savings?.reduce((sum, saving) => sum + saving.target, 0) || 0
  const totalCurrent = savings?.reduce((sum, saving) => sum + saving.current, 0) || 0

  const saving = addSavingsMutation.isPending || updateSavingsMutation.isPending

  return (
    <AppShell>
      <PageHeader
        title="Savings"
        summary={savings?.length > 0 && `${formatCurrency(totalCurrent)} saved of ${formatCurrency(totalTarget)}, ${Math.round((totalCurrent / totalTarget) * 100)}% across ${plural(savings.length, 'goal')}`}
      >
        <Button variant="highlight" onClick={openNewForm}>
          <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
          Add goal
        </Button>
      </PageHeader>

      {isLoadingError ? (
        <LoadError what="savings goals" onRetry={() => refetch()} retrying={isFetching} />
      ) : isPending ? (
        <ListSkeleton />
      ) : savings.length === 0 ? (
        <EmptyState title="No savings goals yet" message="Pick something to save for, with an amount and a date to aim at.">
          <Button onClick={openNewForm}>Add goal</Button>
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {savings.map(goal => (
            <GoalCard key={goal.id} goal={goal} onEdit={() => handleEdit(goal)} onDelete={() => setDeletingSavings(goal)} />
          ))}
        </ul>
      )}

      {showForm && (
        <Dialog title={editingSavings ? 'Edit goal' : 'Add goal'} onClose={closeForm}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Field id="goalName" label="What are you saving for?" error={errors.goalName}>
              <Input placeholder="Emergency fund, motorbike" {...register('goalName')} />
            </Field>
            <Field id="target" label={`Target amount (${currency})`} error={errors.target}>
              <Input type="number" inputMode="decimal" step="0.01" {...register('target')} />
            </Field>
            <Field id="current" label={`Saved so far (${currency})`} error={errors.current}>
              <Input type="number" inputMode="decimal" step="0.01" {...register('current')} />
            </Field>
            <Field id="deadline" label="Target date" error={errors.deadline}>
              <DatePickerComponent
                selected={selectedDate}
                onChange={(date) => {
                  setSelectedDate(date)
                  setValue('deadline', date, { shouldValidate: true })
                }}
              />
            </Field>
            <DialogActions>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingSavings ? 'Save changes' : 'Add goal'}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      {deletingSavings && (
        <ConfirmDialog
          title={`Delete ${deletingSavings.goal_name}?`}
          message="The goal and its progress are removed. This cannot be undone."
          confirmLabel="Delete goal"
          pending={deleteSavingsMutation.isPending}
          onConfirm={() => deleteSavingsMutation.mutate(deletingSavings.id)}
          onClose={() => setDeletingSavings(null)}
        />
      )}
    </AppShell>
  )
}

function GoalCard({ goal, onEdit, onDelete }) {
  const { formatCurrency } = useCurrency()
  const reached = goal.current >= goal.target
  const progress = reached ? 100 : Math.floor((goal.current / goal.target) * 100)
  const days = dayNumber(goal.deadline) - dayNumber(new Date())
  const late = !reached && days < 0

  let time = `${plural(days, 'day')} left, until ${formatDate(goal.deadline)}`
  if (reached) time = 'Goal reached'
  else if (late) time = `${plural(-days, 'day')} past ${formatDate(goal.deadline)}`
  else if (days === 0) time = `Due today, ${formatDate(goal.deadline)}`

  return (
    <Card as="li">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 pt-1">
          <h2 className="break-words text-lg font-semibold">{goal.goal_name}</h2>
          <p className={cn('text-[15px] text-muted-foreground', late && 'text-destructive', reached && 'text-positive')}>{time}</p>
        </div>
        <RowActions name={goal.goal_name} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <p className="mt-5 mb-2 flex justify-between text-[15px]">
        <span><span className="font-semibold">{formatCurrency(goal.current)}</span> of {formatCurrency(goal.target)}</span>
        <span className="font-semibold">{progress}%</span>
      </p>
      <ProgressBar value={progress} label={`Progress towards ${goal.goal_name}`} />
      {!reached && <p className="mt-2 text-sm text-muted-foreground">{formatCurrency(goal.target - goal.current)} to go</p>}
    </Card>
  )
}
