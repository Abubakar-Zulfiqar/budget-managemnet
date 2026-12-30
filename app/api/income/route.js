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
      .from('incomes')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: false })

    if (month && year) {
      const { startDate, endDate } = getMonthRange(month, year)
      query = query
        .gte('date', startDate)
        .lte('date', endDate)
    }

    const { data: incomes, error } = await query

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch incomes' }, { status: 500 })
    }

    return NextResponse.json({ incomes })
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

    const { amount, source, date } = await request.json()

    // Validate required fields
    if (!amount || !source) {
      return NextResponse.json(
        { error: 'Missing required fields: amount, source' },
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

    const { data: income, error } = await supabase
      .from('incomes')
      .insert({
        user_id: user.id,
        amount: parseFloat(amount),
        source,
        date: date ? new Date(date).toISOString() : new Date().toISOString()
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: 'Failed to create income' }, { status: 500 })
    }

    return NextResponse.json({ income })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
