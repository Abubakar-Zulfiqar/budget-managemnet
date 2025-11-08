import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// GET all payments for a specific loan
export async function GET(request, context) {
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

        const { id: loanId } = await context.params

        // Verify loan ownership
        const { data: loan, error: loanError } = await supabase
            .from('loans')
            .select('*')
            .eq('id', loanId)
            .eq('user_id', user.id)
            .single()

        if (loanError || !loan) {
            return NextResponse.json({ error: 'Loan not found' }, { status: 404 })
        }

        const { data: payments, error } = await supabase
            .from('loan_payments')
            .select('*')
            .eq('loan_id', loanId)
            .order('payment_date', { ascending: false })

        if (error) throw error

        return NextResponse.json({ payments, loan })
    } catch (error) {
        console.error('Error fetching loan payments:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}

// POST create new loan payment
export async function POST(request, context) {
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

        const { id: loanId } = await context.params
        const body = await request.json()
        const { amount, paymentDate, note } = body

        // Validate required fields
        if (!amount) {
            return NextResponse.json(
                { error: 'Missing required field: amount' },
                { status: 400 }
            )
        }

        // Validate amount is positive
        if (amount <= 0) {
            return NextResponse.json(
                { error: 'Payment amount must be greater than 0' },
                { status: 400 }
            )
        }

        // Verify loan ownership and get loan details
        const { data: loan, error: loanError } = await supabase
            .from('loans')
            .select('*')
            .eq('id', loanId)
            .eq('user_id', user.id)
            .single()

        if (loanError || !loan) {
            return NextResponse.json({ error: 'Loan not found' }, { status: 404 })
        }

        // Validate payment amount
        if (amount > loan.remaining_amount) {
            return NextResponse.json(
                { error: `Payment amount cannot exceed remaining amount (${loan.remaining_amount})` },
                { status: 400 }
            )
        }

        const { data: payment, error } = await supabase
            .from('loan_payments')
            .insert([
                {
                    loan_id: loanId,
                    user_id: user.id,
                    amount: amount,
                    payment_date: paymentDate || new Date().toISOString(),
                    note: note || null
                }
            ])
            .select()
            .single()

        if (error) throw error

        // Fetch updated loan
        const { data: updatedLoan } = await supabase
            .from('loans')
            .select('*')
            .eq('id', loanId)
            .single()

        return NextResponse.json({ payment, loan: updatedLoan }, { status: 201 })
    } catch (error) {
        console.error('Error creating loan payment:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}


