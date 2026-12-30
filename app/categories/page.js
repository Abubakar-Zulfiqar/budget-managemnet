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
import { Card } from '@/components/ui/card'
import { RowActions } from '@/components/EntryList'
import { fetchWithAuth } from '@/lib/api-utils'

const categorySchema = yup.object({
  name: yup.string().trim().required('Category name is required'),
})

export default function CategoriesPage() {
  const [showForm, setShowForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [deletingCategory, setDeletingCategory] = useState(null)
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: categories, isPending, isLoadingError, isFetching, refetch } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/categories')
      const data = await response.json()
      return data.categories || []
    },
    enabled: !!user
  })

  const addCategoryMutation = useMutation({
    mutationFn: async (categoryData) => {
      const response = await fetchWithAuth('/api/categories', {
        method: 'POST',
        body: JSON.stringify(categoryData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['categories'])
      closeForm()
    }
  })

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, ...categoryData }) => {
      const response = await fetchWithAuth(`/api/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(categoryData)
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['categories'])
      closeForm()
    }
  })

  const deleteCategoryMutation = useMutation({
    mutationFn: async (categoryId) => {
      const response = await fetchWithAuth(`/api/categories/${categoryId}`, {
        method: 'DELETE'
      })
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['categories'])
      setDeletingCategory(null)
    }
  })

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue
  } = useForm({
    resolver: yupResolver(categorySchema)
  })

  const closeForm = () => {
    setShowForm(false)
    setEditingCategory(null)
    reset({ name: '' })
  }

  const openNewForm = () => {
    setEditingCategory(null)
    reset({ name: '' })
    setShowForm(true)
  }

  const onSubmit = (data) => {
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, ...data })
    } else {
      addCategoryMutation.mutate(data)
    }
  }

  const handleEdit = (category) => {
    setEditingCategory(category)
    setValue('name', category.name)
    setShowForm(true)
  }

  const saving = addCategoryMutation.isPending || updateCategoryMutation.isPending

  return (
    <AppShell>
      <PageHeader title="Categories" summary="Sort your expenses so you can see where the money goes">
        <Button variant="highlight" onClick={openNewForm}>
          <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
          Add category
        </Button>
      </PageHeader>

      {isLoadingError ? (
        <LoadError what="categories" onRetry={() => refetch()} retrying={isFetching} />
      ) : isPending ? (
        <ListSkeleton />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories yet" message="Every expense needs one. Start with a few, such as food, transport and bills.">
          <Button onClick={openNewForm}>Add category</Button>
        </EmptyState>
      ) : (
        <Card className="max-w-2xl divide-y px-5 py-1 sm:px-6 sm:py-1">
          {categories.map((category) => (
            <div key={category.id} className="flex min-h-14 items-center justify-between gap-3 py-1">
              <p className="min-w-0 break-words text-[15px] font-medium">{category.name}</p>
              <RowActions name={category.name} onEdit={() => handleEdit(category)} onDelete={() => setDeletingCategory(category)} />
            </div>
          ))}
        </Card>
      )}

      {showForm && (
        <Dialog title={editingCategory ? 'Edit category' : 'Add category'} onClose={closeForm}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Field id="name" label="Name" error={errors.name}>
              <Input placeholder="Food, transport" {...register('name')} />
            </Field>
            <DialogActions>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingCategory ? 'Save changes' : 'Add category'}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
            </DialogActions>
          </form>
        </Dialog>
      )}

      {deletingCategory && (
        <ConfirmDialog
          title={`Delete ${deletingCategory.name}?`}
          message="A category that has expenses cannot be deleted. Move those expenses first."
          confirmLabel="Delete category"
          pending={deleteCategoryMutation.isPending}
          onConfirm={() => deleteCategoryMutation.mutate(deletingCategory.id)}
          onClose={() => setDeletingCategory(null)}
        />
      )}
    </AppShell>
  )
}
