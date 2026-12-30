import { createClient } from '@supabase/supabase-js'
import * as yup from 'yup'
import { supabase } from '@/lib/supabase'

export const newPasswordFields = {
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
  confirmPassword: yup.string().required('Confirm password is required').oneOf([yup.ref('password')], 'Passwords must match'),
}

const messages = {
  invalid_credentials: 'Your current password is not right.',
  otp_expired: 'That code is wrong or has expired. Check it, or send a new one.',
  over_email_send_rate_limit: 'Too many codes were requested. Wait a minute, then try again.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes, then try again.',
  same_password: 'Choose a password that is different from your old one.',
}

/** Wording for the errors Supabase returns while changing a password */
export function getPasswordError(error) {
  if (messages[error.code]) return messages[error.code]
  // Its own servers failing, the mail server refusing, or no connection
  if (!error.status || error.status >= 500) return 'Something went wrong on our side. Please try again in a few minutes.'
  return error.message
}

/** Emails a code. Succeeds for unknown addresses too, so nobody can test who has an account. */
export function sendResetCode(email) {
  return supabase.auth.resetPasswordForEmail(email)
}

/**
 * Swaps an emailed code for a new password.
 *
 * Entering a code signs the user in, which would open the app before the new
 * password is saved. A separate client keeps that session out of the app. It also
 * remembers that the code was accepted, because a code works only once and the
 * new password can still be refused.
 */
export function createPasswordReset(email) {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'password-reset' },
  })
  let codeAccepted = false

  return async (code, password) => {
    if (!codeAccepted) {
      const { error } = await client.auth.verifyOtp({ email, token: code, type: 'recovery' })
      if (error) return { error }
      codeAccepted = true
    }
    const { error } = await client.auth.updateUser({ password })
    // Sign out everywhere, in case someone else knew the old password
    if (!error) await client.auth.signOut()
    return { error }
  }
}

export async function changePassword(email, currentPassword, newPassword) {
  // Signing in again proves it is the owner and not someone at an unlocked screen
  const { error: wrongPassword } = await supabase.auth.signInWithPassword({ email, password: currentPassword })
  if (wrongPassword) return { error: wrongPassword }

  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (!error) await supabase.auth.signOut({ scope: 'others' })
  return { error }
}
