'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { FormError } from '@/components/AuthCard'
import { Button } from '@/components/ui/button'
import { Dialog, DialogActions } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { useNotification } from '@/contexts/NotificationContext'
import { changePassword, getPasswordError, newPasswordFields } from '@/lib/password'

const schema = yup.object({
  currentPassword: yup.string().required('Enter your current password'),
  ...newPasswordFields,
})

export default function ChangePasswordDialog({ onClose }) {
  const { user } = useAuth()
  const { success } = useNotification()
  const [showPasswords, setShowPasswords] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(schema) })

  const onSubmit = async ({ currentPassword, password }) => {
    setError('')
    const { error } = await changePassword(user.email, currentPassword, password)
    if (error) {
      setError(getPasswordError(error))
      return
    }
    success('Your other devices have been signed out.', 'Password changed')
    onClose()
  }

  const type = showPasswords ? 'text' : 'password'

  return (
    <Dialog title="Change password" onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field
          id="currentPassword"
          label="Current password"
          error={errors.currentPassword}
          action={
            <Button type="button" variant="link" size="text" onClick={() => setShowPasswords(!showPasswords)}>
              {showPasswords ? 'Hide' : 'Show'}
            </Button>
          }
        >
          <Input type={type} autoComplete="current-password" {...register('currentPassword')} />
        </Field>
        <Field id="password" label="New password" error={errors.password}>
          <Input type={type} autoComplete="new-password" {...register('password')} />
        </Field>
        <Field id="confirmPassword" label="Confirm new password" error={errors.confirmPassword}>
          <Input type={type} autoComplete="new-password" {...register('confirmPassword')} />
        </Field>
        <p className="text-sm text-muted-foreground">
          Forgotten it? Sign out, then choose &ldquo;Forgot password?&rdquo; on the sign-in page.
        </p>
        {error && <FormError>{error}</FormError>}
        <DialogActions>
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Change password'}</Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
