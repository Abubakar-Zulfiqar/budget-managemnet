import { createClient } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/**
 * Create a Supabase client for a single server request.
 * Never query user data with the shared client from lib/supabase on the server:
 * it carries no user token, so Row-Level Security treats it as anonymous.
 * @param {string} [token] - The user's access token
 */
export function createRequestClient(token) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      ...(token && { global: { headers: { Authorization: `Bearer ${token}` } } })
    }
  )
}

/**
 * Get the authenticated user plus a Supabase client that acts as that user
 * @param {Request} request - The incoming request
 * @returns {Promise<{user: Object|null, supabase: Object|null}>}
 */
export async function getAuth(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '')
  if (!token) return { user: null, supabase: null }

  const client = createRequestClient(token)
  const { data, error } = await client.auth.getUser(token)
  if (error || !data?.user) return { user: null, supabase: null }

  return { user: data.user, supabase: client }
}

// Pakistan is UTC+5 all year. Servers run in UTC, so month limits must be set explicitly.
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000

/**
 * First and last instant of a calendar month in Pakistan time
 * @param {string|number} month - 1-12
 * @param {string|number} year
 */
export function getMonthRange(month, year) {
  const start = Date.UTC(Number(year), Number(month) - 1, 1) - PKT_OFFSET_MS
  const next = Date.UTC(Number(year), Number(month), 1) - PKT_OFFSET_MS
  return {
    startDate: new Date(start).toISOString(),
    endDate: new Date(next - 1).toISOString()
  }
}

/**
 * Whether a value is a usable amount of money
 * @param {*} value
 * @param {boolean} [allowZero]
 */
export function isValidAmount(value, allowZero = false) {
  if (value === null || value === undefined || value === '') return false
  const amount = Number(value)
  return Number.isFinite(amount) && (allowZero ? amount >= 0 : amount > 0)
}

/**
 * Authenticated fetch wrapper for client-side API calls
 * Automatically includes the authorization token from Supabase session.
 * Throws with the server's error message when the request fails.
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options (method, body, etc.)
 * @returns {Promise<Response>} - Fetch response
 */
export async function fetchWithAuth(url, options = {}) {
  // Get the current session token
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token

  // Merge headers with authorization
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token && { 'Authorization': `Bearer ${token}` })
  }

  // Make the fetch request with auth headers
  const response = await fetch(url, {
    ...options,
    headers
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error || `Request failed (${response.status})`)
  }

  return response
}

/**
 * Standard API response helper
 * @param {Object} data - Response data
 * @param {number} status - HTTP status code
 * @returns {Response} - Standardized response
 */
export function createResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })
}

/**
 * Error response helper
 * @param {string} message - Error message
 * @param {number} status - HTTP status code
 * @returns {Response} - Error response
 */
export function createErrorResponse(message, status = 500) {
  return createResponse({ error: message }, status)
}

/**
 * Validation helper for required fields
 * @param {Object} data - Data to validate
 * @param {Array} requiredFields - Array of required field names
 * @returns {Object|null} - Validation error or null if valid
 */
export function validateRequiredFields(data, requiredFields) {
  const missing = requiredFields.filter(field => !data[field])
  if (missing.length > 0) {
    return {
      error: `Missing required fields: ${missing.join(', ')}`,
      status: 400
    }
  }
  return null
}

