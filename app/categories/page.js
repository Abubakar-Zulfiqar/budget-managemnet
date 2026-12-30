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
import { Plus, Edit, Trash2, Tag } from 'lucide-react'
import { fetchWithAuth } from '@/lib/api-utils'

const categorySchema = yup.object({
  name: yup.string().trim().required('Category name is required'),
})

export default function CategoriesPage() {
  const [showForm, setShowForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const { user, loading } = useAuth()
  const router = useRouter()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [user, loading, router])

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await fetchWithAuth('/api/categories')
      const data = await response.json()
      return data.categories || []
    }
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

  const handleDelete = (categoryId) => {
    if (confirm('Are you sure you want to delete this category?')) {
      deleteCategoryMutation.mutate(categoryId)
    }
  }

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
                <h1 className="text-3xl font-bold tracking-tight">Categories</h1>
                <p className="text-muted-foreground">Manage your expense categories</p>
              </div>
              <Button onClick={openNewForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
            </div>

            {/* Add Category Form */}
            {showForm && (
              <Card>
                <CardHeader>
                  <CardTitle>{editingCategory ? 'Edit Category' : 'Add New Category'}</CardTitle>
                  <CardDescription>
                    {editingCategory ? 'Update category details' : 'Create a new expense category'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Category Name</Label>
                      <Input
                        id="name"
                        placeholder="e.g., Food, Transport, Entertainment"
                        {...register('name')}
                        className={errors.name ? 'border-destructive' : ''}
                      />
                      {errors.name && (
                        <p className="text-sm text-destructive">{errors.name.message}</p>
                      )}
                    </div>

                    <div className="flex space-x-2">
                      <Button type="submit" disabled={addCategoryMutation.isPending || updateCategoryMutation.isPending}>
                        {(addCategoryMutation.isPending || updateCategoryMutation.isPending) ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Saving...
                          </>
                        ) : (
                          editingCategory ? 'Update' : 'Add Category'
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

            {/* Categories List */}
            <Card>
              <CardHeader>
                <CardTitle>Expense Categories</CardTitle>
                <CardDescription>All your expense categories</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                        <div className="h-10 w-10 bg-muted animate-pulse rounded-full"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted animate-pulse rounded w-1/4"></div>
                        </div>
                        <div className="flex space-x-2">
                          <div className="h-8 w-8 bg-muted animate-pulse rounded"></div>
                          <div className="h-8 w-8 bg-muted animate-pulse rounded"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : categories?.length === 0 ? (
                  <div className="text-center py-8">
                    <Tag className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-2 text-sm font-medium text-foreground">No categories created</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Get started by creating your first category.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {categories?.map((category) => (
                      <div key={category.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                            <Tag className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium">{category.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(category)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(category.id)}
                            className="text-destructive hover:text-destructive"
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
