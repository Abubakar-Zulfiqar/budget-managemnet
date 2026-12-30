import { NextResponse } from 'next/server'
import { getAuth, getMonthRange, isValidAmount } from '@/lib/api-utils'

export async function GET(request) {
  try {
    const { user, supabase } = await getAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month')
    const year = searchParams.get('year')

    let query = supabase
      .from('expenses')
      .select(`
        *,
        categories (
          id,
          name
        )
      `)
      .eq('user_id', user.id)
      .order('date', { ascending: false })

    if (month && year) {
      const { startDate, endDate } = getMonthRange(month, year)
      query = query
        .gte('date', startDate)
        .lte('date', endDate)
    }

    const { data: expenses, error } = await query

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch expenses' }, { status: 500 })
    }

    return NextResponse.json({ expenses })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const { user, supabase } = await getAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { amount, categoryId, note, date } = await request.json()

    // Validate required fields
    if (!amount || !categoryId) {
      return NextResponse.json(
        { error: 'Missing required fields: amount, categoryId' },
        { status: 400 }
      )
    }

    // Validate amount is positive
    if (!isValidAmount(amount)) {
      return NextResponse.json(
        { error: 'Amount must be greater than 0' },
        { status: 400 }
      )
    }

    const { data: expense, error } = await supabase
      .from('expenses')
      .insert({
        user_id: user.id,
        amount: parseFloat(amount),
        category_id: categoryId,
        note,
        date: date ? new Date(date).toISOString() : new Date().toISOString()
      })
      .select(`
        *,
        categories (
          id,
          name
        )
      `)
      .single()

    if (error) {
      return NextResponse.json({ error: 'Failed to create expense' }, { status: 500 })
    }

    return NextResponse.json({ expense })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
