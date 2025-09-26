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

export async function PUT(request, { params }) {
  try {
    const user = await getUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = params
    const { goalName, target, current, deadline } = await request.json()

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

export async function DELETE(request, { params }) {
  try {
    const user = await getUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = params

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
