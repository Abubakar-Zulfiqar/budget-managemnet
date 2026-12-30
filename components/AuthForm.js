'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field } from '@/components/ui/field'
import { Card } from '@/components/ui/card'
import { Logo } from '@/components/Logo'
import CurrencySelect from '@/components/CurrencySelect'
import { DEFAULT_CURRENCY } from '@/lib/currency'
import { Loader2 } from 'lucide-react'

const signInSchema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
})

const signUpSchema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  currency: yup.string().required('Currency is required'),
  confirmPassword: yup.string().oneOf([yup.ref('password'), null], 'Passwords must match').required('Confirm password is required'),
})

export default function AuthForm() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const { signIn, signUp } = useAuth()

  const schema = isSignUp ? signUpSchema : signInSchema

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { currency: DEFAULT_CURRENCY },
  })

  const onSubmit = async (data) => {
    setLoading(true)
    setError('')
    setMessage('')

    try {
      if (isSignUp) {
        const { data: result, error } = await signUp(data.email, data.password, data.currency)
        if (error) throw error
        // Supabase returns no session while email confirmation is switched on
        if (!result.session) {
          setIsSignUp(false)
          setMessage('Account created. If you receive a confirmation email, open its link first, then sign in.')
        }
      } else {
        const { error } = await signIn(data.email, data.password)
        if (error) throw error
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleMode = () => {
    setIsSignUp(!isSignUp)
    setError('')
    setMessage('')
    reset()
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-7 p-4">
      <Logo />
      <Card className="w-full max-w-md rounded-panel p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          {isSignUp ? 'Create your account' : 'Sign in to your account'}
        </h1>
        <p className="mt-1 mb-6 text-[15px] text-muted-foreground">See what you can spend each day until the month ends.</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Field id="email" label="Email" error={errors.email}>
            <Input type="email" autoComplete="email" {...register('email')} />
          </Field>

          <Field
            id="password"
            label="Password"
            error={errors.password}
            action={
              <Button type="button" variant="link" size="text" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? 'Hide' : 'Show'}
              </Button>
            }
          >
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              {...register('password')}
            />
          </Field>

          {isSignUp && (
            <>
              <Field id="confirmPassword" label="Confirm password" error={errors.confirmPassword}>
                <Input type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...register('confirmPassword')} />
              </Field>
              <div className="space-y-2">
                <Field id="currency" label="Currency" error={errors.currency}>
                  <CurrencySelect {...register('currency')} />
                </Field>
                <p className="text-sm text-muted-foreground">You can change this later in Settings.</p>
              </div>
            </>
          )}

          {message && <p role="status" className="rounded-control bg-muted p-3.5 text-[15px]">{message}</p>}
          {error && <p role="alert" className="rounded-control bg-destructive/10 p-3.5 text-[15px] text-destructive">{error}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isSignUp ? 'Sign up' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-6 text-center text-[15px] text-muted-foreground">
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
          <Button type="button" variant="link" size="text" onClick={toggleMode} className="mx-0 px-1 text-[15px]">
            {isSignUp ? 'Sign in' : 'Sign up'}
          </Button>
        </p>
      </Card>
    </main>
  )
}
