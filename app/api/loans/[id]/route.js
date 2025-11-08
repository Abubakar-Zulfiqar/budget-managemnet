import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

// PUT update loan
export async function PUT(request, context) {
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

        const { id } = await context.params
        const body = await request.json()
        const { personName, loanType, totalAmount, remainingAmount, interestRate, startDate, dueDate, note, status } = body

        // Verify loan ownership
        const { data: existingLoan, error: fetchError } = await supabase
            .from('loans')
            .select('*')
            .eq('id', id)
            .eq('user_id', user.id)
            .single()

        if (fetchError || !existingLoan) {
            return NextResponse.json({ error: 'Loan not found' }, { status: 404 })
        }

        const { data: loan, error } = await supabase
            .from('loans')
            .update({
                person_name: personName,
                loan_type: loanType,
                total_amount: totalAmount,
                remaining_amount: remainingAmount !== undefined ? remainingAmount : existingLoan.remaining_amount,
                interest_rate: interestRate || 0,
                start_date: startDate,
                due_date: dueDate || null,
                note: note || null,
                status: status || existingLoan.status,
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .eq('user_id', user.id)
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({ loan })
    } catch (error) {
        console.error('Error updating loan:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}

// DELETE loan
export async function DELETE(request, context) {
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

        const { id } = await context.params

        const { error } = await supabase
            .from('loans')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id)

        if (error) throw error

        return NextResponse.json({ message: 'Loan deleted successfully' })
    } catch (error) {
        console.error('Error deleting loan:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}


