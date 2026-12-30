import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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

        const { data: rows, error } = await supabase
            .from('loans')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        if (error) throw error

        // The database only updates status when a loan is saved, so work out overdue here
        const now = new Date()
        const loans = rows.map(loan => (
            loan.status === 'active' && loan.due_date && new Date(loan.due_date) < now
                ? { ...loan, status: 'overdue' }
                : loan
        ))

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

        // Validate required fields
        if (!personName || !loanType || !totalAmount || !startDate) {
            return NextResponse.json(
                { error: 'Missing required fields: personName, loanType, totalAmount, startDate' },
                { status: 400 }
            )
        }

        // Validate loan type
        if (!['given', 'taken'].includes(loanType)) {
            return NextResponse.json(
                { error: 'Invalid loan type. Must be "given" or "taken"' },
                { status: 400 }
            )
        }

        // Validate amount is positive
        if (totalAmount <= 0) {
            return NextResponse.json(
                { error: 'Total amount must be greater than 0' },
                { status: 400 }
            )
        }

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


