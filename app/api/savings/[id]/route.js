import { NextResponse } from 'next/server'
import { getAuth, isValidAmount } from '@/lib/api-utils'

export async function PUT(request, context) {
  try {
    const { user, supabase } = await getAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params
    const { goalName, target, current, deadline } = await request.json()

    if (!goalName?.trim() || !deadline || !isValidAmount(target) || !isValidAmount(current, true)) {
      return NextResponse.json({ error: 'A goal name, deadline, positive target and non-negative current amount are required' }, { status: 400 })
    }

    const { data: saving, error } = await supabase
      .from('savings')
      .update({
        goal_name: goalName,
        target: parseFloat(target),
        current: parseFloat(current),
        deadline: new Date(deadline).toISOString()
      })
      .eq('id', id)
      .eq('user_id', user.id) // Ensure user can only update their own savings
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: 'Failed to update saving' }, { status: 500 })
    }

    return NextResponse.json({ saving })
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

    const { error } = await supabase
      .from('savings')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id) // Ensure user can only delete their own savings

    if (error) {
      return NextResponse.json({ error: 'Failed to delete saving' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
