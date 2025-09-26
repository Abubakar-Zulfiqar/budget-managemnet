import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

async function getUser(request) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader) return null

  const token = authHeader.replace('Bearer ', '')
  const { data: { user }, error } = await supabase.auth.getUser(token)
  
  if (error || !user) return null
  return user
}

export async function GET(request) {
  try {
    const user = await getUser(request)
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
      const startDate = new Date(year, month - 1, 1).toISOString()
      const endDate = new Date(year, month, 0).toISOString()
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
    const user = await getUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { amount, source, date } = await request.json()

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
