'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Loader2 } from 'lucide-react'
import AuthCard, { FormError, FormMessage } from '@/components/AuthCard'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { useNotification } from '@/contexts/NotificationContext'
import { createPasswordReset, getPasswordError, newPasswordFields, sendResetCode } from '@/lib/password'

const RESEND_SECONDS = 60 // Supabase refuses a second email to the same person sooner

const emailSchema = yup.object({
  email: yup.string().trim().email('Invalid email').required('Email is required'),
})

const resetSchema = yup.object({
  // Supabase projects can be set to send 6 to 10 digits
  code: yup.string().transform(value => value.replace(/\s/g, '')).required('Enter the code from the email').matches(/^\d{6,10}$/, 'The code is numbers only, at least 6 of them'),
  ...newPasswordFields,
})

/** Forgotten password: ask for the email, then for the code sent to it and a new password */
export default function ResetPasswordForm({ initialEmail, onBack }) {
  const [email, setEmail] = useState(null)

  return email
    ? <NewPasswordStep email={email} onBack={onBack} />
    : <EmailStep initialEmail={initialEmail} onSent={setEmail} onBack={onBack} />
}

function EmailStep({ initialEmail, onSent, onBack }) {
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(emailSchema),
    defaultValues: { email: initialEmail },
  })

  const onSubmit = async ({ email }) => {
    setError('')
    const { error } = await sendResetCode(email)
    if (error) setError(getPasswordError(error))
    else onSent(email)
  }

  return (
    <AuthCard title="Reset your password" description="We'll email you a code to set a new one.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field id="email" label="Email" error={errors.email}>
          <Input type="email" autoComplete="email" autoFocus {...register('email')} />
        </Field>
        {error && <FormError>{error}</FormError>}
        <SubmitButton busy={isSubmitting}>Send code</SubmitButton>
      </form>
      <BackLink onClick={onBack} />
    </AuthCard>
  )
}

function NewPasswordStep({ email, onBack }) {
  const { signIn } = useAuth()
  const { success } = useNotification()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [wait, setWait] = useState(RESEND_SECONDS)
  const resetPassword = useRef(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(resetSchema) })

  useEffect(() => {
    if (wait === 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  const onSubmit = async ({ code, password }) => {
    setError('')
    setMessage('')
    resetPassword.current ??= createPasswordReset(email)
    const { error } = await resetPassword.current(code, password)
    if (error) {
      setError(getPasswordError(error))
      return
    }
    success('Use your new password from now on.', 'Password changed')
    // Signing in opens the app. If it fails, the sign-in form is the place to try again.
    const { error: signInError } = await signIn(email, password)
    if (signInError) onBack()
  }

  const resend = async () => {
    setError('')
    setMessage('')
    setWait(RESEND_SECONDS)
    const { error } = await sendResetCode(email)
    if (error) setError(getPasswordError(error))
    else setMessage('We sent a new code. Only the newest one works.')
  }

  const type = showPassword ? 'text' : 'password'

  return (
    <AuthCard
      title="Check your email"
      description={<>If <span className="font-medium break-words text-foreground">{email}</span> has an account, a code is on its way. It can take a minute, so check your spam folder too.</>}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field id="code" label="Code from the email" error={errors.code}>
          <Input inputMode="numeric" autoComplete="one-time-code" autoFocus {...register('code')} />
        </Field>
        <Field
          id="password"
          label="New password"
          error={errors.password}
          action={
            <Button type="button" variant="link" size="text" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? 'Hide' : 'Show'}
            </Button>
          }
        >
          <Input type={type} autoComplete="new-password" {...register('password')} />
        </Field>
        <Field id="confirmPassword" label="Confirm new password" error={errors.confirmPassword}>
          <Input type={type} autoComplete="new-password" {...register('confirmPassword')} />
        </Field>
        {message && <FormMessage>{message}</FormMessage>}
        {error && <FormError>{error}</FormError>}
        <SubmitButton busy={isSubmitting}>Change password</SubmitButton>
        <Button type="button" variant="outline" className="w-full" disabled={wait > 0 || isSubmitting} onClick={resend}>
          {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
        </Button>
      </form>
      <BackLink onClick={onBack} />
    </AuthCard>
  )
}

function SubmitButton({ busy, children }) {
  return (
    <Button type="submit" className="w-full" disabled={busy}>
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  )
}

function BackLink({ onClick }) {
  return (
    <p className="mt-6 text-center">
      <Button type="button" variant="link" size="text" onClick={onClick} className="mx-0 px-1 text-[15px]">Back to sign in</Button>
    </p>
  )
}
