'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '@/contexts/AuthContext'
import AppShell from '@/components/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DatePickerComponent } from '@/components/ui/date-picker'
import { Plus } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Dialog, DialogActions, ConfirmDialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { EmptyState, ListSkeleton, LoadError, PageHeader, ProgressBar } from '@/components/ui/page'
import { RowActions } from '@/components/EntryList'
import { describeDue } from '@/lib/daily'
import { useCurrency } from '@/lib/use-currency'
import { cn, formatDate } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'

const loanSchema = yup.object({
    personName: yup.string().required('Person name is required'),
    loanType: yup.string().required('Loan type is required'),
    totalAmount: yup.number().typeError('Enter an amount').positive('Amount must be positive').required('Total amount is required'),
    interestRate: yup.number().typeError('Enter a number').min(0, 'Interest rate cannot be negative'),
    startDate: yup.date().required('Start date is required'),
    dueDate: yup.date().nullable(),
    note: yup.string(),
})

const paymentSchema = yup.object({
    amount: yup.number().typeError('Enter an amount').positive('Amount must be positive').required('Amount is required'),
    paymentDate: yup.date().required('Payment date is required'),
    note: yup.string(),
})

export default function LoansPage() {
    const { currency, formatCurrency } = useCurrency()
    const [showLoanForm, setShowLoanForm] = useState(false)
    const [showPaymentForm, setShowPaymentForm] = useState(false)
    const [editingLoan, setEditingLoan] = useState(null)
    const [selectedLoan, setSelectedLoan] = useState(null)
    const [deletingLoan, setDeletingLoan] = useState(null)
    const [selectedStartDate, setSelectedStartDate] = useState(new Date())
    const [selectedDueDate, setSelectedDueDate] = useState(null)
    const [selectedPaymentDate, setSelectedPaymentDate] = useState(new Date())
    const { user } = useAuth()
    const queryClient = useQueryClient()

    // Fetch loans
    const { data: loansData, isPending: isLoadingLoans, isLoadingError, isFetching, refetch } = useQuery({
        queryKey: ['loans'],
        queryFn: async () => {
            const response = await fetchWithAuth('/api/loans')
            const data = await response.json()
            return data
        },
        enabled: !!user
    })

    // Fetch payments for selected loan
    const { data: paymentsData, isLoading: isLoadingPayments, isLoadingError: paymentsFailed, refetch: refetchPayments } = useQuery({
        queryKey: ['loan-payments', selectedLoan?.id],
        queryFn: async () => {
            const response = await fetchWithAuth(`/api/loans/${selectedLoan.id}/payments`)
            const data = await response.json()
            return data
        },
        enabled: !!selectedLoan
    })

    // Add loan mutation
    const addLoanMutation = useMutation({
        mutationFn: async (loanData) => {
            const response = await fetchWithAuth('/api/loans', {
                method: 'POST',
                body: JSON.stringify(loanData)
            })
            const data = await response.json()
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['loans'])
            queryClient.invalidateQueries(['dashboard'])
            resetLoanForm()
            setShowLoanForm(false)
        }
    })

    // Update loan mutation
    const updateLoanMutation = useMutation({
        mutationFn: async ({ id, ...loanData }) => {
            const response = await fetchWithAuth(`/api/loans/${id}`, {
                method: 'PUT',
                body: JSON.stringify(loanData)
            })
            const data = await response.json()
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['loans'])
            queryClient.invalidateQueries(['dashboard'])
            resetLoanForm()
            setShowLoanForm(false)
            setEditingLoan(null)
        }
    })

    // Delete loan mutation
    const deleteLoanMutation = useMutation({
        mutationFn: async (loanId) => {
            const response = await fetchWithAuth(`/api/loans/${loanId}`, {
                method: 'DELETE'
            })
            const data = await response.json()
            return data
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['loans'])
            queryClient.invalidateQueries(['dashboard'])
            setDeletingLoan(null)
        }
    })

    // Add payment mutation
    const addPaymentMutation = useMutation({
        mutationFn: async ({ loanId, paymentData }) => {
            const response = await fetchWithAuth(`/api/loans/${loanId}/payments`, {
                method: 'POST',
                body: JSON.stringify(paymentData)
            })
            const data = await response.json()
            return data
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries(['loans'])
            queryClient.invalidateQueries(['loan-payments', selectedLoan?.id])
            queryClient.invalidateQueries(['dashboard'])
            resetPaymentForm()
            setShowPaymentForm(false)
            // Update selected loan with new data
            if (data.loan) {
                setSelectedLoan(data.loan)
            }
        }
    })

    const {
        register: registerLoan,
        handleSubmit: handleSubmitLoan,
        formState: { errors: loanErrors },
        reset: resetLoanForm,
        setValue: setLoanValue
    } = useForm({
        resolver: yupResolver(loanSchema),
        defaultValues: {
            startDate: new Date(),
            interestRate: 0
        }
    })

    const {
        register: registerPayment,
        handleSubmit: handleSubmitPayment,
        formState: { errors: paymentErrors },
        reset: resetPaymentForm,
        setValue: setPaymentValue
    } = useForm({
        resolver: yupResolver(paymentSchema),
        defaultValues: {
            paymentDate: new Date()
        }
    })

    const onSubmitLoan = (data) => {
        if (editingLoan) {
            updateLoanMutation.mutate({ id: editingLoan.id, ...data })
        } else {
            addLoanMutation.mutate(data)
        }
    }

    const onSubmitPayment = (data) => {
        addPaymentMutation.mutate({
            loanId: selectedLoan.id,
            paymentData: data
        })
    }

    const handleEditLoan = (loan) => {
        setEditingLoan(loan)
        setLoanValue('personName', loan.person_name)
        setLoanValue('loanType', loan.loan_type)
        setLoanValue('totalAmount', loan.total_amount)
        setLoanValue('interestRate', loan.interest_rate || 0)
        const startDate = new Date(loan.start_date)
        setSelectedStartDate(startDate)
        setLoanValue('startDate', startDate)
        if (loan.due_date) {
            const dueDate = new Date(loan.due_date)
            setSelectedDueDate(dueDate)
            setLoanValue('dueDate', dueDate)
        } else {
            setSelectedDueDate(null)
            setLoanValue('dueDate', null)
        }
        setLoanValue('note', loan.note || '')
        setShowLoanForm(true)
    }

    const openNewLoan = () => {
        setEditingLoan(null)
        resetLoanForm()
        setSelectedStartDate(new Date())
        setSelectedDueDate(null)
        setShowLoanForm(true)
    }

    const closeLoanForm = () => {
        setShowLoanForm(false)
        setEditingLoan(null)
        resetLoanForm()
    }

    const handleStartDateChange = (date) => {
        setSelectedStartDate(date)
        setLoanValue('startDate', date, { shouldValidate: true })
    }

    const handleDueDateChange = (date) => {
        setSelectedDueDate(date)
        setLoanValue('dueDate', date, { shouldValidate: true })
    }

    const handlePaymentDateChange = (date) => {
        setSelectedPaymentDate(date)
        setPaymentValue('paymentDate', date, { shouldValidate: true })
    }

    const handleClosePayments = () => {
        setSelectedLoan(null)
        setShowPaymentForm(false)
        resetPaymentForm()
    }

    // Overdue loans go first and settled ones last
    const rank = (loan) => loan.status === 'completed' ? 2 : describeDue(loan).overdue ? 0 : 1
    const loans = [...(loansData?.loans || [])].sort((a, b) => rank(a) - rank(b))
    const payments = paymentsData?.payments || []

    // Calculate statistics
    const totalGiven = loans
        .filter(l => l.loan_type === 'given')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

    const totalTaken = loans
        .filter(l => l.loan_type === 'taken')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

    const savingLoan = addLoanMutation.isPending || updateLoanMutation.isPending

    return (
        <AppShell>
            <PageHeader title="Loans" summary="Money you have lent and borrowed">
                <Button variant="highlight" onClick={openNewLoan}>
                    <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
                    Add loan
                </Button>
            </PageHeader>

            {isLoadingError ? (
                <LoadError what="loans" onRetry={() => refetch()} retrying={isFetching} />
            ) : isLoadingLoans ? (
                <ListSkeleton />
            ) : loans.length === 0 ? (
                <EmptyState title="No loans yet" message="Record money you lend or borrow, then add payments until it is settled.">
                    <Button onClick={openNewLoan}>Add loan</Button>
                </EmptyState>
            ) : (
                <>
                    <dl className="flex flex-wrap gap-x-12 gap-y-4">
                        <div>
                            <dt className="text-[15px] text-muted-foreground">You are owed</dt>
                            <dd className="text-2xl font-semibold tracking-tight">{formatCurrency(totalGiven)}</dd>
                        </div>
                        <div>
                            <dt className="text-[15px] text-muted-foreground">You owe</dt>
                            <dd className="text-2xl font-semibold tracking-tight">{formatCurrency(totalTaken)}</dd>
                        </div>
                    </dl>
                    <ul className="space-y-3">
                        {loans.map(loan => (
                            <LoanRow
                                key={loan.id}
                                loan={loan}
                                onPayments={() => setSelectedLoan(loan)}
                                onEdit={() => handleEditLoan(loan)}
                                onDelete={() => setDeletingLoan(loan)}
                            />
                        ))}
                    </ul>
                </>
            )}

            {showLoanForm && (
                <Dialog title={editingLoan ? 'Edit loan' : 'Add loan'} onClose={closeLoanForm} className="sm:max-w-2xl">
                    <form onSubmit={handleSubmitLoan(onSubmitLoan)} className="space-y-5" noValidate>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <Field id="personName" label="Person" error={loanErrors.personName}>
                                <Input autoComplete="off" {...registerLoan('personName')} />
                            </Field>
                            <Field id="loanType" label="Type" error={loanErrors.loanType}>
                                <Select {...registerLoan('loanType')}>
                                    <option value="">Select type</option>
                                    <option value="given">I lent money</option>
                                    <option value="taken">I borrowed money</option>
                                </Select>
                            </Field>
                            <Field id="totalAmount" label={`Total amount (${currency})`} error={loanErrors.totalAmount}>
                                <Input type="number" inputMode="decimal" step="0.01" {...registerLoan('totalAmount')} />
                            </Field>
                            <Field id="interestRate" label="Interest rate (%)" error={loanErrors.interestRate}>
                                <Input type="number" inputMode="decimal" step="0.01" {...registerLoan('interestRate')} />
                            </Field>
                            <Field id="startDate" label="Start date" error={loanErrors.startDate}>
                                <DatePickerComponent selected={selectedStartDate} onChange={handleStartDateChange} />
                            </Field>
                            <Field id="dueDate" label="Due date (optional)" error={loanErrors.dueDate}>
                                <DatePickerComponent selected={selectedDueDate} onChange={handleDueDateChange} />
                            </Field>
                        </div>
                        <Field id="loanNote" label="Note (optional)">
                            <Input {...registerLoan('note')} />
                        </Field>
                        <DialogActions>
                            <Button type="submit" disabled={savingLoan}>
                                {savingLoan ? 'Saving...' : editingLoan ? 'Save changes' : 'Add loan'}
                            </Button>
                            <Button type="button" variant="outline" onClick={closeLoanForm}>Cancel</Button>
                        </DialogActions>
                    </form>
                </Dialog>
            )}

            {selectedLoan && (
                <Dialog
                    title={`Payments ${selectedLoan.loan_type === 'given' ? 'from' : 'to'} ${selectedLoan.person_name}`}
                    description={selectedLoan.status === 'completed'
                        ? `Settled. ${formatCurrency(selectedLoan.total_amount)} paid in full.`
                        : `${formatCurrency(selectedLoan.remaining_amount)} left of ${formatCurrency(selectedLoan.total_amount)}`}
                    onClose={handleClosePayments}
                >
                    <div className="space-y-6">
                        {!showPaymentForm && selectedLoan.status !== 'completed' && (
                            <Button
                                className="w-full"
                                onClick={() => {
                                    setShowPaymentForm(true)
                                    setSelectedPaymentDate(new Date())
                                    setPaymentValue('amount', selectedLoan.remaining_amount)
                                }}
                            >
                                Add payment
                            </Button>
                        )}

                        {showPaymentForm && (
                            <form onSubmit={handleSubmitPayment(onSubmitPayment)} className="space-y-5" noValidate>
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <Field id="paymentAmount" label={`Amount (${currency})`} error={paymentErrors.amount}>
                                        <Input type="number" inputMode="decimal" step="0.01" {...registerPayment('amount')} />
                                    </Field>
                                    <Field id="paymentDate" label="Payment date" error={paymentErrors.paymentDate}>
                                        <DatePickerComponent selected={selectedPaymentDate} onChange={handlePaymentDateChange} />
                                    </Field>
                                </div>
                                <Field id="paymentNote" label="Note (optional)">
                                    <Input {...registerPayment('note')} />
                                </Field>
                                <DialogActions>
                                    <Button type="submit" disabled={addPaymentMutation.isPending}>
                                        {addPaymentMutation.isPending ? 'Saving...' : 'Add payment'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setShowPaymentForm(false)
                                            resetPaymentForm()
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                </DialogActions>
                            </form>
                        )}

                        <section>
                            <h3 className="font-semibold">Previous payments</h3>
                            {isLoadingPayments ? (
                                <p role="status" className="py-4 text-[15px] text-muted-foreground">Loading payments...</p>
                            ) : paymentsFailed ? (
                                <div className="flex items-center justify-between gap-4 py-2">
                                    <p className="text-[15px] text-muted-foreground">Could not load the payments.</p>
                                    <Button variant="outline" onClick={() => refetchPayments()}>Try again</Button>
                                </div>
                            ) : payments.length === 0 ? (
                                <p className="py-4 text-[15px] text-muted-foreground">No payments yet.</p>
                            ) : (
                                <ul className="divide-y">
                                    {payments.map((payment) => (
                                        <li key={payment.id} className="flex items-start justify-between gap-4 py-3 text-[15px]">
                                            <div className="min-w-0">
                                                <p>{formatDate(payment.payment_date)}</p>
                                                {payment.note && <p className="break-words text-sm text-muted-foreground">{payment.note}</p>}
                                            </div>
                                            <span className="shrink-0 font-semibold">{formatCurrency(payment.amount)}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                </Dialog>
            )}

            {deletingLoan && (
                <ConfirmDialog
                    title={`Delete the loan ${deletingLoan.loan_type === 'given' ? 'to' : 'from'} ${deletingLoan.person_name}?`}
                    message="Its payments are deleted too. This cannot be undone."
                    confirmLabel="Delete loan"
                    pending={deleteLoanMutation.isPending}
                    onConfirm={() => deleteLoanMutation.mutate(deletingLoan.id)}
                    onClose={() => setDeletingLoan(null)}
                />
            )}
        </AppShell>
    )
}

function LoanRow({ loan, onPayments, onEdit, onDelete }) {
    const { formatCurrency } = useCurrency()
    const given = loan.loan_type === 'given'
    const settled = loan.status === 'completed'
    const paid = loan.total_amount - loan.remaining_amount
    const { overdue, relative } = describeDue(loan)

    let due = 'No due date'
    if (loan.due_date) {
        const date = formatDate(loan.due_date)
        due = overdue ? `Overdue since ${date}` : settled ? `Was due on ${date}` : `Due ${relative}, on ${date}`
    }

    return (
        <Card as="li" className="grid gap-x-8 gap-y-3 md:grid-cols-[1fr_minmax(0,240px)_auto] md:items-center">
            <div className="min-w-0 space-y-0.5 text-[15px]">
                <h2 className="break-words text-base font-semibold">
                    {settled
                        ? `${given ? 'Loan to' : 'Loan from'} ${loan.person_name}, settled`
                        : given
                            ? `${loan.person_name} owes you ${formatCurrency(loan.remaining_amount)}`
                            : `You owe ${loan.person_name} ${formatCurrency(loan.remaining_amount)}`}
                </h2>
                <p className={cn(overdue ? 'font-medium text-destructive' : 'text-muted-foreground')}>{due}</p>
                <p className="text-muted-foreground">
                    {given ? 'Lent' : 'Borrowed'} on {formatDate(loan.start_date)}
                    {Number(loan.interest_rate) > 0 && `, ${Number(loan.interest_rate)}% interest`}
                </p>
                {loan.note && <p className="break-words text-muted-foreground">{loan.note}</p>}
            </div>
            <div>
                <p className="mb-2 text-sm text-muted-foreground">{formatCurrency(paid)} of {formatCurrency(loan.total_amount)} paid</p>
                <ProgressBar value={(paid / loan.total_amount) * 100} label={`Paid on the loan with ${loan.person_name}`} />
            </div>
            <div className="flex items-center justify-between gap-1">
                <Button variant="outline" onClick={onPayments}>Payments</Button>
                <RowActions name={`loan with ${loan.person_name}`} onEdit={onEdit} onDelete={onDelete} />
            </div>
        </Card>
    )
}
