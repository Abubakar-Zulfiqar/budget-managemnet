'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '@/contexts/AuthContext'
import Navigation from '@/components/Navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { DatePickerComponent } from '@/components/ui/date-picker'
import { Plus, Edit, Trash2, HandCoins, TrendingUp, TrendingDown, DollarSign, Calendar, User, Clock, CheckCircle, AlertCircle, X } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { fetchWithAuth } from '@/lib/api-utils'

const loanSchema = yup.object({
    personName: yup.string().required('Person name is required'),
    loanType: yup.string().required('Loan type is required'),
    totalAmount: yup.number().positive('Amount must be positive').required('Total amount is required'),
    interestRate: yup.number().min(0, 'Interest rate cannot be negative'),
    startDate: yup.date().required('Start date is required'),
    dueDate: yup.date().nullable(),
    note: yup.string(),
})

const paymentSchema = yup.object({
    amount: yup.number().positive('Amount must be positive').required('Amount is required'),
    paymentDate: yup.date().required('Payment date is required'),
    note: yup.string(),
})

export default function LoansPage() {
    const [showLoanForm, setShowLoanForm] = useState(false)
    const [showPaymentForm, setShowPaymentForm] = useState(false)
    const [editingLoan, setEditingLoan] = useState(null)
    const [selectedLoan, setSelectedLoan] = useState(null)
    const [selectedStartDate, setSelectedStartDate] = useState(new Date())
    const [selectedDueDate, setSelectedDueDate] = useState(null)
    const [selectedPaymentDate, setSelectedPaymentDate] = useState(new Date())
    const { user, loading } = useAuth()
    const router = useRouter()
    const queryClient = useQueryClient()

    useEffect(() => {
        if (!loading && !user) {
            router.push('/')
        }
    }, [user, loading, router])

    // Fetch loans
    const { data: loansData, isLoading: isLoadingLoans } = useQuery({
        queryKey: ['loans'],
        queryFn: async () => {
            const response = await fetchWithAuth('/api/loans')
            const data = await response.json()
            return data
        },
        enabled: !!user
    })

    // Fetch payments for selected loan
    const { data: paymentsData, isLoading: isLoadingPayments } = useQuery({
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

    const handleDeleteLoan = (loanId) => {
        if (confirm('Are you sure you want to delete this loan? This will also delete all associated payments.')) {
            deleteLoanMutation.mutate(loanId)
            if (selectedLoan?.id === loanId) {
                setSelectedLoan(null)
            }
        }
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

    const handleViewPayments = (loan) => {
        setSelectedLoan(loan)
    }

    const handleClosePayments = () => {
        setSelectedLoan(null)
        setShowPaymentForm(false)
        resetPaymentForm()
    }

    const loans = loansData?.loans || []
    const payments = paymentsData?.payments || []

    // Calculate statistics
    const totalGiven = loans
        .filter(l => l.loan_type === 'given')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

    const totalTaken = loans
        .filter(l => l.loan_type === 'taken')
        .reduce((sum, l) => sum + parseFloat(l.remaining_amount), 0)

    const activeLoans = loans.filter(l => l.status === 'active').length
    const overdueLoans = loans.filter(l => l.status === 'overdue').length

    if (loading || isLoadingLoans) {
        return (
            <div className="min-h-screen bg-background">
                <Navigation />
                <main className="lg:pl-64 pt-16 lg:pt-0">
                    <div className="p-4 lg:p-8">
                        <div className="flex items-center justify-center h-64">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    </div>
                </main>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-background">
            <Navigation />
            <main className="lg:pl-64 pt-16 lg:pt-0">
                <div className="p-4 lg:p-8">
                    <div className="space-y-6">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div>
                                <h1 className="text-3xl font-bold">Loan Management</h1>
                                <p className="text-muted-foreground">Track loans you've given or taken</p>
                            </div>
                            <Button onClick={() => {
                                setShowLoanForm(true)
                                setEditingLoan(null)
                                resetLoanForm()
                                setSelectedStartDate(new Date())
                                setSelectedDueDate(null)
                            }}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add Loan
                            </Button>
                        </div>

                        {/* Statistics Cards */}
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Loans Given</CardTitle>
                                    <TrendingUp className="h-4 w-4 text-green-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-green-600">{formatCurrency(totalGiven)}</div>
                                    <p className="text-xs text-muted-foreground">Amount to receive</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Loans Taken</CardTitle>
                                    <TrendingDown className="h-4 w-4 text-red-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-red-600">{formatCurrency(totalTaken)}</div>
                                    <p className="text-xs text-muted-foreground">Amount to pay</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
                                    <Clock className="h-4 w-4 text-blue-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-blue-600">{activeLoans}</div>
                                    <p className="text-xs text-muted-foreground">In progress</p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Overdue</CardTitle>
                                    <AlertCircle className="h-4 w-4 text-orange-600" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold text-orange-600">{overdueLoans}</div>
                                    <p className="text-xs text-muted-foreground">Need attention</p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Loan Form */}
                        {showLoanForm && (
                            <Card className="border-primary">
                                <CardHeader>
                                    <CardTitle>{editingLoan ? 'Edit Loan' : 'Add New Loan'}</CardTitle>
                                    <CardDescription>
                                        {editingLoan ? 'Update loan details' : 'Record a new loan transaction'}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmitLoan(onSubmitLoan)} className="space-y-4">
                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="personName">Person Name *</Label>
                                                <Input
                                                    id="personName"
                                                    placeholder="John Doe"
                                                    {...registerLoan('personName')}
                                                    className={loanErrors.personName ? 'border-destructive' : ''}
                                                />
                                                {loanErrors.personName && (
                                                    <p className="text-sm text-destructive">{loanErrors.personName.message}</p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="loanType">Loan Type *</Label>
                                                <select
                                                    id="loanType"
                                                    {...registerLoan('loanType')}
                                                    className={`flex h-10 w-full rounded-md border ${loanErrors.loanType ? 'border-destructive' : 'border-input'
                                                        } bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                                                >
                                                    <option value="">Select type</option>
                                                    <option value="given">Given (I lent money)</option>
                                                    <option value="taken">Taken (I borrowed money)</option>
                                                </select>
                                                {loanErrors.loanType && (
                                                    <p className="text-sm text-destructive">{loanErrors.loanType.message}</p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="totalAmount">Total Amount *</Label>
                                                <Input
                                                    id="totalAmount"
                                                    type="number"
                                                    step="0.01"
                                                    placeholder="10000"
                                                    {...registerLoan('totalAmount')}
                                                    className={loanErrors.totalAmount ? 'border-destructive' : ''}
                                                />
                                                {loanErrors.totalAmount && (
                                                    <p className="text-sm text-destructive">{loanErrors.totalAmount.message}</p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="interestRate">Interest Rate (%)</Label>
                                                <Input
                                                    id="interestRate"
                                                    type="number"
                                                    step="0.01"
                                                    placeholder="0"
                                                    {...registerLoan('interestRate')}
                                                    className={loanErrors.interestRate ? 'border-destructive' : ''}
                                                />
                                                {loanErrors.interestRate && (
                                                    <p className="text-sm text-destructive">{loanErrors.interestRate.message}</p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="startDate">Start Date *</Label>
                                                <DatePickerComponent
                                                    selected={selectedStartDate}
                                                    onChange={handleStartDateChange}
                                                    placeholder="Select start date"
                                                    className={loanErrors.startDate ? 'border-destructive' : ''}
                                                />
                                                {loanErrors.startDate && (
                                                    <p className="text-sm text-destructive">{loanErrors.startDate.message}</p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="dueDate">Due Date (Optional)</Label>
                                                <DatePickerComponent
                                                    selected={selectedDueDate}
                                                    onChange={handleDueDateChange}
                                                    placeholder="Select due date"
                                                    className={loanErrors.dueDate ? 'border-destructive' : ''}
                                                />
                                                {loanErrors.dueDate && (
                                                    <p className="text-sm text-destructive">{loanErrors.dueDate.message}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="note">Note</Label>
                                            <Input
                                                id="note"
                                                placeholder="Additional details..."
                                                {...registerLoan('note')}
                                            />
                                        </div>

                                        <div className="flex space-x-2">
                                            <Button
                                                type="submit"
                                                disabled={addLoanMutation.isPending || updateLoanMutation.isPending}
                                            >
                                                {(addLoanMutation.isPending || updateLoanMutation.isPending) ? (
                                                    <>
                                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                        Saving...
                                                    </>
                                                ) : (
                                                    editingLoan ? 'Update Loan' : 'Add Loan'
                                                )}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => {
                                                    setShowLoanForm(false)
                                                    setEditingLoan(null)
                                                    resetLoanForm()
                                                }}
                                            >
                                                Cancel
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        )}

                        {/* Loans List */}
                        <div className="grid gap-4">
                            {loans.length === 0 ? (
                                <Card>
                                    <CardContent className="flex flex-col items-center justify-center py-10">
                                        <HandCoins className="h-12 w-12 text-muted-foreground mb-4" />
                                        <p className="text-muted-foreground">No loans recorded yet</p>
                                        <Button
                                            onClick={() => setShowLoanForm(true)}
                                            variant="outline"
                                            className="mt-4"
                                        >
                                            <Plus className="mr-2 h-4 w-4" />
                                            Add Your First Loan
                                        </Button>
                                    </CardContent>
                                </Card>
                            ) : (
                                loans.map((loan) => {
                                    const progress = ((loan.total_amount - loan.remaining_amount) / loan.total_amount) * 100
                                    const isOverdue = loan.status === 'overdue'
                                    const isCompleted = loan.status === 'completed'

                                    return (
                                        <Card key={loan.id} className={isOverdue ? 'border-orange-500' : isCompleted ? 'border-green-500' : ''}>
                                            <CardContent className="pt-6">
                                                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                                    <div className="flex-1 space-y-3">
                                                        <div className="flex items-start justify-between">
                                                            <div className="flex-1">
                                                                <div className="flex items-center gap-2 mb-1">
                                                                    <User className="h-4 w-4 text-muted-foreground" />
                                                                    <h3 className="font-semibold text-lg">{loan.person_name}</h3>
                                                                    {loan.loan_type === 'given' ? (
                                                                        <span className="px-2 py-1 text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded">
                                                                            Given
                                                                        </span>
                                                                    ) : (
                                                                        <span className="px-2 py-1 text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded">
                                                                            Taken
                                                                        </span>
                                                                    )}
                                                                    {isCompleted && (
                                                                        <span className="px-2 py-1 text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded flex items-center gap-1">
                                                                            <CheckCircle className="h-3 w-3" />
                                                                            Completed
                                                                        </span>
                                                                    )}
                                                                    {isOverdue && (
                                                                        <span className="px-2 py-1 text-xs bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 rounded flex items-center gap-1">
                                                                            <AlertCircle className="h-3 w-3" />
                                                                            Overdue
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                                                                    <div>
                                                                        <p className="text-xs text-muted-foreground">Total Amount</p>
                                                                        <p className="font-semibold">{formatCurrency(loan.total_amount)}</p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-xs text-muted-foreground">Remaining</p>
                                                                        <p className="font-semibold text-orange-600">{formatCurrency(loan.remaining_amount)}</p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-xs text-muted-foreground">Interest Rate</p>
                                                                        <p className="font-semibold">{loan.interest_rate}%</p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-xs text-muted-foreground">Due Date</p>
                                                                        <p className="font-semibold">
                                                                            {loan.due_date ? formatDate(loan.due_date) : 'No deadline'}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                {loan.note && (
                                                                    <p className="text-sm text-muted-foreground mt-2">{loan.note}</p>
                                                                )}

                                                                {/* Progress Bar */}
                                                                <div className="mt-3">
                                                                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                                                                        <span>Progress</span>
                                                                        <span>{progress.toFixed(0)}% paid</span>
                                                                    </div>
                                                                    <div className="w-full bg-secondary rounded-full h-2">
                                                                        <div
                                                                            className={`h-2 rounded-full transition-all ${isCompleted ? 'bg-green-500' : 'bg-primary'
                                                                                }`}
                                                                            style={{ width: `${Math.min(progress, 100)}%` }}
                                                                        ></div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex md:flex-col gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleViewPayments(loan)}
                                                        >
                                                            <DollarSign className="h-4 w-4 md:mr-2" />
                                                            <span className="hidden md:inline">Payments</span>
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => handleEditLoan(loan)}
                                                        >
                                                            <Edit className="h-4 w-4 md:mr-2" />
                                                            <span className="hidden md:inline">Edit</span>
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="destructive"
                                                            onClick={() => handleDeleteLoan(loan.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4 md:mr-2" />
                                                            <span className="hidden md:inline">Delete</span>
                                                        </Button>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    )
                                })
                            )}
                        </div>

                        {/* Payments Modal/Panel */}
                        {selectedLoan && (
                            <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                                <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                                    <CardHeader className="flex flex-row items-center justify-between">
                                        <div>
                                            <CardTitle>Payment History</CardTitle>
                                            <CardDescription>
                                                {selectedLoan.person_name} - Remaining: {formatCurrency(selectedLoan.remaining_amount)}
                                            </CardDescription>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={handleClosePayments}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        {/* Add Payment Form */}
                                        {!showPaymentForm && selectedLoan.status !== 'completed' && (
                                            <Button
                                                onClick={() => {
                                                    setShowPaymentForm(true)
                                                    setSelectedPaymentDate(new Date())
                                                    setPaymentValue('amount', selectedLoan.remaining_amount)
                                                }}
                                                className="w-full"
                                            >
                                                <Plus className="mr-2 h-4 w-4" />
                                                Add Payment
                                            </Button>
                                        )}

                                        {showPaymentForm && (
                                            <form onSubmit={handleSubmitPayment(onSubmitPayment)} className="space-y-4 p-4 border rounded-lg">
                                                <div className="grid gap-4 md:grid-cols-2">
                                                    <div className="space-y-2">
                                                        <Label htmlFor="amount">Amount *</Label>
                                                        <Input
                                                            id="amount"
                                                            type="number"
                                                            step="0.01"
                                                            placeholder="Amount"
                                                            {...registerPayment('amount')}
                                                            className={paymentErrors.amount ? 'border-destructive' : ''}
                                                        />
                                                        {paymentErrors.amount && (
                                                            <p className="text-sm text-destructive">{paymentErrors.amount.message}</p>
                                                        )}
                                                    </div>

                                                    <div className="space-y-2">
                                                        <Label htmlFor="paymentDate">Payment Date *</Label>
                                                        <DatePickerComponent
                                                            selected={selectedPaymentDate}
                                                            onChange={handlePaymentDateChange}
                                                            placeholder="Select payment date"
                                                            className={paymentErrors.paymentDate ? 'border-destructive' : ''}
                                                        />
                                                        {paymentErrors.paymentDate && (
                                                            <p className="text-sm text-destructive">{paymentErrors.paymentDate.message}</p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <Label htmlFor="paymentNote">Note</Label>
                                                    <Input
                                                        id="paymentNote"
                                                        placeholder="Payment details..."
                                                        {...registerPayment('note')}
                                                    />
                                                </div>

                                                <div className="flex space-x-2">
                                                    <Button
                                                        type="submit"
                                                        disabled={addPaymentMutation.isPending}
                                                    >
                                                        {addPaymentMutation.isPending ? (
                                                            <>
                                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                                Saving...
                                                            </>
                                                        ) : (
                                                            'Add Payment'
                                                        )}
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
                                                </div>
                                            </form>
                                        )}

                                        {/* Payments List */}
                                        <div className="space-y-3">
                                            <h4 className="font-semibold">Previous Payments</h4>
                                            {isLoadingPayments ? (
                                                <div className="flex items-center justify-center py-8">
                                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                                                </div>
                                            ) : payments.length === 0 ? (
                                                <p className="text-sm text-muted-foreground text-center py-8">No payments recorded yet</p>
                                            ) : (
                                                <div className="space-y-2">
                                                    {payments.map((payment) => (
                                                        <div
                                                            key={payment.id}
                                                            className="flex items-center justify-between p-3 border rounded-lg"
                                                        >
                                                            <div>
                                                                <p className="font-semibold">{formatCurrency(payment.amount)}</p>
                                                                <p className="text-xs text-muted-foreground">
                                                                    {formatDate(payment.payment_date)}
                                                                </p>
                                                                {payment.note && (
                                                                    <p className="text-sm text-muted-foreground mt-1">{payment.note}</p>
                                                                )}
                                                            </div>
                                                            <CheckCircle className="h-5 w-5 text-green-600" />
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    )
}


