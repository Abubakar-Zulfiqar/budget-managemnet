# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Budget Management App for Pakistan - A full-stack Next.js 15 application for personal finance tracking with AI-powered features. Built with React 19, Supabase (PostgreSQL), and Hugging Face AI models. Each user picks their own currency (PKR by default).

## Development Commands

```bash
# Install dependencies
npm install

# Development server (uses Turbopack)
npm run dev

# Production build (uses Turbopack)
npm run build

# Run production server
npm start
```

**Development URL:** http://localhost:3000

## Environment Variables

Required in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
HUGGING_FACE_API_KEY=hf_your_api_key_here
```

## Tech Stack

- **Framework:** Next.js 15 (App Router) with React 19 and JavaScript
- **Database:** Supabase (PostgreSQL with Row-Level Security)
- **Authentication:** Supabase Auth (JWT-based)
- **Styling:** TailwindCSS 4 with shadcn/ui components
- **State:** TanStack React Query (server state) + Context API (auth, theme, notifications)
- **AI:** Hugging Face Inference API (Facebook BART-large-mnli for categorization)
- **Charts:** Recharts
- **Forms:** React Hook Form + Yup validation
- **Data:** Papa Parse (CSV), XLSX (Excel)

## Architecture Patterns

### API Authentication Flow

All API routes follow this pattern:

1. Client includes `Authorization: Bearer <token>` header (automatically via `fetchWithAuth()`)
2. Server uses `getAuth(request)` from `/lib/api-utils.js` to verify the JWT and get a Supabase client that acts as the user (never query user data on the server with the shared client from `/lib/supabase.js`: RLS treats it as anonymous)
3. Database queries use `auth.uid()` with Row-Level Security (RLS)
4. Users can only access their own data

**Example API route structure:**
```javascript
import { getAuth } from '@/lib/api-utils'

export async function GET(request) {
  const { user, supabase } = await getAuth(request)
  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
  }

  // Query with user.id - RLS ensures user can only see their own data
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('user_id', user.id)

  return new Response(JSON.stringify({ expenses: data }), { status: 200 })
}
```

### Client-Side API Calls

Always use `fetchWithAuth()` from `/lib/api-utils.js` instead of raw `fetch()`:

```javascript
import { fetchWithAuth } from '@/lib/api-utils'

// Automatically includes Authorization header
const response = await fetchWithAuth('/api/expenses', {
  method: 'POST',
  body: JSON.stringify({ amount, categoryId, note, date })
})
```

### State Management Architecture

```
App Root (app/layout.js)
├── QueryClientProvider (TanStack React Query for server state)
│   └── ThemeProvider (dark/light theme toggle)
│       └── NotificationProvider (toast notifications)
│           └── AuthProvider (user auth state, login/logout)
│               └── Page Components
```

All providers configured in `app/providers.js`.

### Database Schema Key Points

**Loan Management Tables** (newly added feature):
- `loans` table tracks money given/taken with auto-status updates
- `loan_payments` table records payments against loans
- Database triggers automatically:
  - Update `remaining_amount` when payments are added/deleted
  - Set loan status to 'completed' when remaining_amount reaches 0
  - Set status to 'overdue' when past due_date

**All tables have:**
- UUID primary keys
- `user_id` foreign key to users table
- Row-Level Security (RLS) enabled
- Indexes on `user_id` and date fields

**Important:** When querying expenses, always JOIN with categories to get category names:
```javascript
const { data } = await supabase
  .from('expenses')
  .select(`
    *,
    categories (
      id,
      name
    )
  `)
  .eq('user_id', user.id)
```

### AI Features Implementation

**Smart Categorization** (`/app/api/ai/categorize/route.js`):
- Uses Facebook BART-large-mnli zero-shot classification
- Fallback to rule-based categorization if API key missing
- First call takes 10-20 seconds (model cold start)
- Subsequent calls: 1-3 seconds

**Financial Insights** (`/app/api/ai/insights/route.js`):
- Currently uses fallback rule-based insights (Hugging Face model often not configured)
- Analyzes spending patterns and generates actionable tips

## Key Architectural Decisions

### Why Client-Side Data Fetching?

All pages use client-side React Query for data fetching (no server components fetching data). This provides:
- Real-time updates with automatic refetching
- Optimistic UI updates
- Built-in caching and synchronization
- Simplified authentication (token passed from client context)

### Why Supabase Client in API Routes?

API routes create an authenticated Supabase client using the JWT token:
```javascript
const { data: { user } } = await supabase.auth.getUser(token)
```
This allows proper RLS enforcement and ensures users can only access their own data.

### Component Structure

- **Pages:** `/app/[route]/page.js` - Use `'use client'` directive
- **UI Components:** `/components/ui/*.js` - shadcn-style reusable components
- **Feature Components:** `/components/*.js` - Dashboard, Navigation, AuthForm, etc.
- **Contexts:** `/contexts/*.js` - Global state providers
- **Utilities:** `/lib/*.js` - Helper functions and Supabase client

## Common Development Patterns

### Adding a New Feature with Database Table

1. Create migration in `/supabase/migrations/YYYYMMDDHHMMSS_feature_name.sql`
2. Include RLS policies in migration
3. Create API route in `/app/api/feature-name/route.js`
4. Use `getAuth(request)` for authentication
5. Create page component in `/app/feature-name/page.js`, wrapped in `AppShell` (`/components/AppShell.js`), which adds the menu and the sign-in check
6. Add navigation link in `/components/Navigation.js`

### Adding a New API Endpoint

```javascript
// /app/api/feature/route.js
import { getAuth, createResponse, createErrorResponse } from '@/lib/api-utils'

export async function GET(request) {
  const { user, supabase } = await getAuth(request)
  if (!user) return createErrorResponse('Unauthorized', 401)

  const { data, error } = await supabase
    .from('table_name')
    .select('*')
    .eq('user_id', user.id)

  if (error) return createErrorResponse(error.message, 500)
  return createResponse({ data })
}
```

### Using React Query in Components

```javascript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchWithAuth } from '@/lib/api-utils'

// Fetch data
const { data, isLoading, error } = useQuery({
  queryKey: ['expenses', month, year],
  queryFn: async () => {
    const response = await fetchWithAuth(`/api/expenses?month=${month}&year=${year}`)
    return response.json()
  }
})

// Mutate data
const queryClient = useQueryClient()
const mutation = useMutation({
  mutationFn: async (newExpense) => {
    const response = await fetchWithAuth('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(newExpense)
    })
    return response.json()
  },
  onSuccess: () => {
    // Invalidate and refetch
    queryClient.invalidateQueries({ queryKey: ['expenses'] })
  }
})
```

## Important Code Locations

### Authentication
- **Context:** `/contexts/AuthContext.js` - User state, login/logout/signup
- **Form:** `/components/AuthForm.js` - Login/signup UI
- **API Utility:** `/lib/api-utils.js:getAuth()` - Server-side auth verification

### Passwords
- **Logic:** `/lib/password.js` - change, reset with an emailed code, and error wording
- **Screens:** `/components/ResetPasswordForm.js` (sign-in page) and `/components/ChangePasswordDialog.js` (Settings)
- **Email:** Supabase Auth sends it, so the app holds no mail password or service key. The mail server and the "Reset password" template are set in the Supabase dashboard; the template's source is `/supabase/templates/reset-password.html`

### Dashboard
- **Component:** `/components/Dashboard.js` - Overview, with the daily figure in `/components/DailyPanel.js`
- **Calculation:** `/lib/daily.js` - What is left this month, shared over the remaining days (Pakistan time)
- **Page:** `/app/page.js` - Dashboard page wrapper
- **API:** `/api/expenses`, `/api/income` - Data sources

### Loan Management (Recent Addition)
- **Table:** `loans` and `loan_payments` (see migrations from Oct 2025)
- **API:** `/app/api/loans/route.js` and `/app/api/loans/[id]/payments/route.js`
- **Page:** `/app/loans/page.js` (LoansPage component)
- **Features:** Track money given/taken, record payments, auto-update status

### Currency
- **List and formatting:** `/lib/currency.js`; the choice is saved in the Supabase Auth user's `user_metadata.currency`, so there is no table for it
- **In components:** `const { currency, formatCurrency } = useCurrency()` from `/lib/use-currency.js`; never hard-code a symbol
- Changing currency relabels amounts, it does not convert them

### Date Handling
- React DatePicker component used throughout
- Dates stored as ISO timestamps in database
- Format dates with `formatDate()` from `/lib/utils.js`

## Path Aliases

Configured in `jsconfig.json`:
```javascript
"@/*": ["./*"]  // Import from root: import { supabase } from '@/lib/supabase'
```

## Deployment

- **Platform:** Vercel (configured with Turbopack builds)
- **Database:** Supabase (includes automatic daily backups)
- **Environment:** All env vars must be set in Vercel project settings
- **Git Branch:** Deployments from `main` branch

## Recent Changes

Per git history:
- Enhanced Dashboard with loading states
- Refactored API routes for centralized authentication (`getUser` function)
- Added loan management features to Reports and Dashboard
- Added React DatePicker for better date selection
- Improved date formatting across components

## Security Considerations

- All API routes verify JWT tokens via `getAuth(request)`
- Row-Level Security (RLS) enforced on all database tables
- Never commit `.env.local` - all secrets in environment variables
- CORS configured in Supabase for Vercel domain
- Users can only access data where `auth.uid() = user_id`

## Testing Approach

`npm test` runs the checks for the daily figure (`tests/daily.test.mjs`) and currency formatting (`tests/currency.test.mjs`). For everything else, use the manual testing checklist in README.md:
- Authentication flows (signup/login/logout)
- CRUD operations for all features
- AI categorization and insights
- CSV/Excel import/export
- Responsive design on mobile/tablet/desktop
- Theme toggle (dark/light mode)

## Known Limitations

- AI insights often fall back to rule-based (Hugging Face API key not always configured)
- First AI call has 10-20 second cold start (model loading)
- Free tier limits: Hugging Face ~30K chars/month
- Automated tests cover only the daily figure and currency formatting
- No TypeScript (JavaScript only)
