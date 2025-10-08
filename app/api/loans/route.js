import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getUser } from '@/lib/api-utils'

// GET all loans for authenticated user
export async function GET(request) {
    try {
        const authHeader = request.headers.get('authorization')
        if (!authHeader) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const token = authHeader.replace('Bearer ', '')

        // Create authenticated Supabase client with user's token
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
            {
                global: {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            }
        )

        const { data: { user }, error: authError } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { data: loans, error } = await supabase
            .from('loans')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        if (error) throw error

        return NextResponse.json({ loans })
    } catch (error) {
        console.error('Error fetching loans:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}

// POST create new loan
export async function POST(request) {
    try {
        const authHeader = request.headers.get('authorization')
        if (!authHeader) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const token = authHeader.replace('Bearer ', '')

        // Create authenticated Supabase client with user's token
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
            {
                global: {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            }
        )

        const { data: { user }, error: authError } = await supabase.auth.getUser()

        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { personName, loanType, totalAmount, interestRate, startDate, dueDate, note } = body

        const { data: loan, error } = await supabase
            .from('loans')
            .insert([
                {
                    user_id: user.id,
                    person_name: personName,
                    loan_type: loanType,
                    total_amount: totalAmount,
                    remaining_amount: totalAmount,
                    interest_rate: interestRate || 0,
                    start_date: startDate,
                    due_date: dueDate || null,
                    note: note || null
                }
            ])
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({ loan }, { status: 201 })
    } catch (error) {
        console.error('Error creating loan:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}


