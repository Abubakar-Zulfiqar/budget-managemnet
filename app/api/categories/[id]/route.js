import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { supabase } from '@/lib/supabase'

async function getUser(request) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader) return null

  const token = authHeader.replace('Bearer ', '')
  const { data: { user }, error } = await supabase.auth.getUser(token)
  
  if (error || !user) return null
  return user
}

export async function DELETE(request, { params }) {
  try {
    const user = await getUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = params

    // Check if category has associated expenses
    const expensesCount = await prisma.expense.count({
      where: { categoryId: id }
    })

    if (expensesCount > 0) {
      return NextResponse.json({ 
        error: 'Cannot delete category with associated expenses' 
      }, { status: 400 })
    }

    await prisma.category.delete({
      where: { 
        id,
        userId: user.id // Ensure user can only delete their own categories
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
