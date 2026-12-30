import { NextResponse } from 'next/server'
import { getAuth, isValidAmount } from '@/lib/api-utils'

export async function PUT(request, context) {
  try {
    const { user, supabase } = await getAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params
    const { amount, categoryId, note, date } = await request.json()

    if (!categoryId || !isValidAmount(amount)) {
      return NextResponse.json({ error: 'A category and an amount greater than 0 are required' }, { status: 400 })
    }

    // First verify the expense belongs to the user
    const { data: existingExpense } = await supabase
      .from('expenses')
      .select('user_id')
      .eq('id', id)
      .single()

    if (!existingExpense || existingExpense.user_id !== user.id) {
      return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 })
    }

    const { data: expense, error } = await supabase
      .from('expenses')
      .update({
        amount: parseFloat(amount),
        category_id: categoryId,
        note,
        date: date ? new Date(date).toISOString() : new Date().toISOString()
      })
      .eq('id', id)
      .select(`
        *,
        categories (
          id,
          name
        )
      `)
      .single()

    if (error) {
      return NextResponse.json({ error: 'Failed to update expense' }, { status: 500 })
    }

    return NextResponse.json({ expense })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request, context) {
  try {
    const { user, supabase } = await getAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params

    // First verify the expense belongs to the user
    const { data: existingExpense } = await supabase
      .from('expenses')
      .select('user_id')
      .eq('id', id)
      .single()

    if (!existingExpense || existingExpense.user_id !== user.id) {
      return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 })
    }

    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)

    if (error) {
      return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
