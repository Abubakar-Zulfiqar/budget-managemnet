'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogActions } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import { DatePickerComponent } from '@/components/ui/date-picker'
import { fetchWithAuth } from '@/lib/api-utils'
import { useCurrency } from '@/lib/use-currency'
import { cn } from '@/lib/utils'

const transactionSchema = yup.object({
  type: yup.string().oneOf(['income', 'expense']).required('Type is required'),
  amount: yup.number().typeError('Enter an amount').positive('Amount must be positive').required('Amount is required'),
  source: yup.string().when('type', {
    is: 'income',
    then: (schema) => schema.required('Source is required'),
    otherwise: (schema) => schema.notRequired()
  }),
  categoryId: yup.string().when('type', {
    is: 'expense',
    then: (schema) => schema.required('Category is required'),
    otherwise: (schema) => schema.notRequired()
  }),
  note: yup.string(),
  date: yup.date().required('Date is required'),
})

export default function QuickAddTransaction({ initialType = 'expense', onClose }) {
  const { currency } = useCurrency()
  const queryClient = useQueryClient()
  const [transactionType, setTransactionType] = useState(initialType)
  const [selectedDate, setSelectedDate] = useState(new Date())

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/categories')
      const data = await response.json()
      return data.categories || []
    },
    enabled: transactionType === 'expense'
  })

  const addTransactionMutation = useMutation({
    mutationFn: async (data) => {
      const endpoint = data.type === 'income' ? '/api/income' : '/api/expenses'
      const payload = data.type === 'income'
        ? { amount: data.amount, source: data.source, date: data.date }
        : { amount: data.amount, categoryId: data.categoryId, note: data.note, date: data.date }

      const response = await fetchWithAuth(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      return response.json()
    },
    onSuccess: (data, variables) => {
      if (variables.type === 'income') {
        queryClient.invalidateQueries(['incomes'])
      } else {
        queryClient.invalidateQueries(['expenses'])
      }
      queryClient.invalidateQueries(['dashboard'])
      onClose()
    }
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    clearErrors
  } = useForm({
    resolver: yupResolver(transactionSchema),
    defaultValues: {
      type: initialType,
      date: new Date()
    }
  })

  const handleTypeChange = (type) => {
    setTransactionType(type)
    setValue('type', type)
    clearErrors()
  }

  const handleDateChange = (date) => {
    setSelectedDate(date)
    setValue('date', date, { shouldValidate: true })
  }

  const onSubmit = (data) => {
    addTransactionMutation.mutate(data)
  }

  return (
    <Dialog title="Add transaction" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div role="group" aria-label="Type" className="grid grid-cols-2 gap-1 rounded-control bg-muted p-1">
          {[['expense', 'Expense'], ['income', 'Income']].map(([type, label]) => (
            <button
              key={type}
              type="button"
              aria-pressed={transactionType === type}
              onClick={() => handleTypeChange(type)}
              className={cn(
                'h-11 rounded-[10px] text-[15px]',
                transactionType === type ? 'bg-card font-semibold' : 'font-medium text-muted-foreground'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <Field id="amount" label={`Amount (${currency})`} error={errors.amount}>
          <Input type="number" inputMode="decimal" step="0.01" {...register('amount')} />
        </Field>

        {transactionType === 'income' ? (
          <Field id="source" label="Source" error={errors.source}>
            <Input placeholder="Salary, freelance work" {...register('source')} />
          </Field>
        ) : (
          <>
            <div className="space-y-2">
              <Field id="categoryId" label="Category" error={errors.categoryId}>
                <Select {...register('categoryId')}>
                  <option value="">Select category</option>
                  {categories?.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </Select>
              </Field>
              {categories?.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  You have no categories yet.{' '}
                  <Link href="/categories" onClick={onClose} className="font-medium text-primary underline">Create one first</Link>.
                </p>
              )}
            </div>
            <Field id="note" label="Note (optional)">
              <Input {...register('note')} />
            </Field>
          </>
        )}

        <Field id="date" label="Date" error={errors.date}>
          <DatePickerComponent selected={selectedDate} onChange={handleDateChange} />
        </Field>

        <DialogActions>
          <Button type="submit" disabled={addTransactionMutation.isPending}>
            {addTransactionMutation.isPending ? 'Adding...' : `Add ${transactionType}`}
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
