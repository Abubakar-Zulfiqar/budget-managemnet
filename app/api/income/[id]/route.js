import { NextResponse } from 'next/server'
import { getAuth, isValidAmount } from '@/lib/api-utils'

export async function PUT(request, context) {
  try {
    const { user, supabase } = await getAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params
    const { amount, source, date } = await request.json()

    if (!source || !isValidAmount(amount)) {
      return NextResponse.json({ error: 'A source and an amount greater than 0 are required' }, { status: 400 })
    }

    // First verify the income belongs to the user
    const { data: existingIncome } = await supabase
      .from('incomes')
      .select('user_id')
      .eq('id', id)
      .single()

    if (!existingIncome || existingIncome.user_id !== user.id) {
      return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 })
    }

    const { data: income, error } = await supabase
      .from('incomes')
      .update({
        amount: parseFloat(amount),
        source,
        date: date ? new Date(date).toISOString() : new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: 'Failed to update income' }, { status: 500 })
    }

    return NextResponse.json({ income })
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

    // First verify the income belongs to the user
    const { data: existingIncome } = await supabase
      .from('incomes')
      .select('user_id')
      .eq('id', id)
      .single()

    if (!existingIncome || existingIncome.user_id !== user.id) {
      return NextResponse.json({ error: 'Not found or unauthorized' }, { status: 404 })
    }

    const { error } = await supabase
      .from('incomes')
      .delete()
      .eq('id', id)

    if (error) {
      return NextResponse.json({ error: 'Failed to delete income' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
