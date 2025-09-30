'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { X, DollarSign, TrendingDown } from 'lucide-react'

const transactionSchema = yup.object({
  type: yup.string().oneOf(['income', 'expense']).required('Type is required'),
  amount: yup.number().positive('Amount must be positive').required('Amount is required'),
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

export default function QuickAddTransaction({ onClose }) {
  const queryClient = useQueryClient()
  const [transactionType, setTransactionType] = useState('expense')

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      
      const response = await fetch('/api/categories', {
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      })
      const data = await response.json()
      return data.categories || []
    },
    enabled: transactionType === 'expense'
  })

  const addTransactionMutation = useMutation({
    mutationFn: async (data) => {
      // Get the current session token
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      const endpoint = data.type === 'income' ? '/api/income' : '/api/expenses'
      const payload = data.type === 'income' 
        ? { amount: data.amount, source: data.source, date: data.date }
        : { amount: data.amount, categoryId: data.categoryId, note: data.note, date: data.date }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify(payload)
      })
      
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to add transaction')
      }
      
      return response.json()
    },
    onSuccess: (data, variables) => {
      if (variables.type === 'income') {
        queryClient.invalidateQueries(['incomes'])
      } else {
        queryClient.invalidateQueries(['expenses'])
      }
      queryClient.invalidateQueries(['dashboard'])
      reset()
      onClose()
    }
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue
  } = useForm({
    resolver: yupResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
      date: new Date().toISOString().split('T')[0]
    }
  })

  const watchType = watch('type')

  const handleTypeChange = (type) => {
    setTransactionType(type)
    setValue('type', type, { shouldValidate: true })
  }

  const onSubmit = (data) => {
    addTransactionMutation.mutate(data)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Quick Add Transaction</CardTitle>
              <CardDescription>Add income or expense quickly</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Transaction Type */}
            <div className="space-y-2">
              <Label>Transaction Type</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={watchType === 'income' ? 'default' : 'outline'}
                  className={watchType === 'income' ? 'bg-green-600 hover:bg-green-700 text-white' : ''}
                  onClick={() => handleTypeChange('income')}
                >
                  <DollarSign className="mr-2 h-4 w-4" />
                  Income
                </Button>
                <Button
                  type="button"
                  variant={watchType === 'expense' ? 'default' : 'outline'}
                  className={watchType === 'expense' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                  onClick={() => handleTypeChange('expense')}
                >
                  <TrendingDown className="mr-2 h-4 w-4" />
                  Expense
                </Button>
              </div>
              <input
                type="hidden"
                {...register('type')}
              />
            </div>

            {/* Amount */}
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

            {/* Income Source */}
            {watchType === 'income' && (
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
            )}

            {/* Expense Category */}
            {watchType === 'expense' && (
              <>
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

                <div className="space-y-2">
                  <Label htmlFor="note">Note (Optional)</Label>
                  <Input
                    id="note"
                    placeholder="Add a note"
                    {...register('note')}
                  />
                </div>
              </>
            )}

            {/* Date */}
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
              <Button 
                type="submit" 
                className="flex-1"
                disabled={addTransactionMutation.isPending}
              >
                {addTransactionMutation.isPending ? 'Adding...' : 'Add Transaction'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
