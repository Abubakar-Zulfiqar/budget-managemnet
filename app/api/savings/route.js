import { NextResponse } from 'next/server'
import { getAuth, isValidAmount } from '@/lib/api-utils'

export async function GET(request) {
  try {
    const { user, supabase } = await getAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: savings, error } = await supabase
      .from('savings')
      .select('*')
      .eq('user_id', user.id)
      .order('deadline', { ascending: true })

    if (error) {
      return NextResponse.json({ error: 'Failed to fetch savings' }, { status: 500 })
    }

    return NextResponse.json({ savings })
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

    const { goalName, target, current, deadline } = await request.json()

    if (!goalName?.trim() || !deadline || !isValidAmount(target) || !isValidAmount(current, true)) {
      return NextResponse.json({ error: 'A goal name, deadline, positive target and non-negative current amount are required' }, { status: 400 })
    }

    const { data: saving, error } = await supabase
      .from('savings')
      .insert({
        user_id: user.id,
        goal_name: goalName,
        target: parseFloat(target),
        current: parseFloat(current),
        deadline: new Date(deadline).toISOString()
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: 'Failed to create saving' }, { status: 500 })
    }

    return NextResponse.json({ saving })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
