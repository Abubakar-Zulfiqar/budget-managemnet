'use client'

import { useState } from 'react'
import AppShell from '@/components/AppShell'
import ChangePasswordDialog from '@/components/ChangePasswordDialog'
import CurrencySelect from '@/components/CurrencySelect'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/contexts/AuthContext'
import { useNotification } from '@/contexts/NotificationContext'
import { useTheme } from '@/contexts/ThemeContext'
import { fetchWithAuth } from '@/lib/api-utils'
import { useCurrency } from '@/lib/use-currency'

const NOT_YET = 'Not available yet'

export default function SettingsPage() {
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { error: notifyError } = useNotification()
  const { currency } = useCurrency()
  const [exporting, setExporting] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  const handleDataExport = async () => {
    setExporting(true)
    try {
      // Fetch all user data
      const [incomesRes, expensesRes, categoriesRes, savingsRes, loansRes] = await Promise.all([
        fetchWithAuth('/api/income'),
        fetchWithAuth('/api/expenses'),
        fetchWithAuth('/api/categories'),
        fetchWithAuth('/api/savings'),
        fetchWithAuth('/api/loans')
      ])

      const [incomesData, expensesData, categoriesData, savingsData, loansData] = await Promise.all([
        incomesRes.json(),
        expensesRes.json(),
        categoriesRes.json(),
        savingsRes.json(),
        loansRes.json()
      ])

      const loans = await Promise.all((loansData.loans || []).map(async (loan) => {
        const response = await fetchWithAuth(`/api/loans/${loan.id}/payments`)
        const { payments } = await response.json()
        return { ...loan, payments }
      }))

      // Create export data
      const exportData = {
        user: {
          email: user.email,
          currency,
          exportDate: new Date().toISOString()
        },
        incomes: incomesData.incomes || [],
        expenses: expensesData.expenses || [],
        categories: categoriesData.categories || [],
        savings: savingsData.savings || [],
        loans
      }

      // Create and download JSON file
      const dataStr = JSON.stringify(exportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `budget-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
      notifyError('Please try again.', 'Could not export your data')
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppShell>
      <PageHeader title="Settings" />

      <div className="max-w-2xl space-y-6">
        <Section title="Profile">
          <div className="space-y-2">
            <Field id="email" label="Email">
              <Input type="email" value={user?.email || ''} disabled readOnly />
            </Field>
            <p className="text-sm text-muted-foreground">Your email cannot be changed.</p>
          </div>
          <Row title="Password" detail="You'll need your current one">
            <Button variant="outline" onClick={() => setChangingPassword(true)}>Change password</Button>
          </Row>
        </Section>

        <Section title="Currency">
          <CurrencyForm key={currency} />
        </Section>

        <Section title="Appearance">
          <Row title="Dark theme" detail="Easier on the eyes at night" id="theme">
            <Switch aria-labelledby="theme" checked={theme === 'dark'} onCheckedChange={toggleTheme} />
          </Row>
        </Section>

        <Section title="Notifications">
          <Row title="Push notifications" detail={NOT_YET} id="push">
            <Switch aria-labelledby="push" checked={false} disabled />
          </Row>
          <Row title="Monthly summary by email" detail={NOT_YET} id="email-updates">
            <Switch aria-labelledby="email-updates" checked={false} disabled />
          </Row>
        </Section>

        <Section title="Privacy and security">
          <Row title="Export your data" detail="Everything you have added, in one JSON file">
            <Button variant="outline" onClick={handleDataExport} disabled={exporting}>
              {exporting ? 'Exporting...' : 'Export data'}
            </Button>
          </Row>
          <Row title="Two-factor sign-in" detail={NOT_YET}>
            <Button variant="outline" disabled>Turn on</Button>
          </Row>
          <Row title="Delete account" detail={NOT_YET}>
            <Button variant="outline" disabled>Delete account</Button>
          </Row>
        </Section>

        <Section title="This device">
          <Row title="Sign out" detail="You can sign back in at any time">
            <Button variant="outline" onClick={signOut}>Sign out</Button>
          </Row>
        </Section>
      </div>

      {changingPassword && <ChangePasswordDialog onClose={() => setChangingPassword(false)} />}
    </AppShell>
  )
}

function CurrencyForm() {
  const { updateCurrency } = useAuth()
  const { currency } = useCurrency()
  const { success, error: notifyError } = useNotification()
  const [selected, setSelected] = useState(currency)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    const { error } = await updateCurrency(selected)
    setSaving(false)
    if (error) notifyError(error.message, 'Could not change your currency')
    else success(`Your amounts are now shown in ${selected}.`, 'Currency changed')
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <Field id="currency" label="Show amounts in">
            <CurrencySelect value={selected} onChange={(event) => setSelected(event.target.value)} />
          </Field>
        </div>
        <Button type="submit" disabled={saving || selected === currency}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Only the currency changes. Amounts you have already added keep the same numbers and are not converted.
      </p>
    </form>
  )
}

function Section({ title, children }) {
  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <div className="space-y-5">{children}</div>
    </Card>
  )
}

function Row({ title, detail, id, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p id={id} className="text-[15px] font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}
