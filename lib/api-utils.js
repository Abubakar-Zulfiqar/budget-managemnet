import { supabase } from '@/lib/supabase'

/**
 * Utility function to get authenticated user from request
 * @param {Request} request - The incoming request
 * @returns {Promise<Object|null>} - User object or null if not authenticated
 */
export async function getUser(request) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader) return null

  const token = authHeader.replace('Bearer ', '')
  const { data: { user }, error } = await supabase.auth.getUser(token)
  
  if (error || !user) return null
  return user
}

/**
 * Authenticated fetch wrapper for client-side API calls
 * Automatically includes the authorization token from Supabase session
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
  return fetch(url, {
    ...options,
    headers
  })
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

