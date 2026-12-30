'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HandCoins, House, LogOut, Menu, Moon, Plus, ReceiptText, Sun } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import { Logo } from '@/components/Logo'
import QuickAddTransaction from '@/components/QuickAddTransaction'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const links = [
  { name: 'Overview', href: '/' },
  { name: 'Income', href: '/income' },
  { name: 'Expenses', href: '/expenses' },
  { name: 'Loans', href: '/loans' },
  { name: 'Savings', href: '/savings' },
  { name: 'Categories', href: '/categories' },
  { name: 'Reports', href: '/reports' },
  { name: 'Settings', href: '/settings' },
]

// The phone bar has room for these; the rest are under More
const barLinks = ['/', '/expenses', '/loans']
const moreLinks = links.filter(link => !barLinks.includes(link.href))

function BarItem({ icon: Icon, label, active }) {
  return (
    <span className={cn('flex flex-col items-center gap-1 text-xs', active ? 'font-bold text-primary' : 'font-medium text-muted-foreground')}>
      <Icon className="h-5 w-5" aria-hidden="true" />
      {label}
    </span>
  )
}

export default function Navigation() {
  const [open, setOpen] = useState(null) // 'add', 'more' or null
  const pathname = usePathname()
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()

  if (!user) return null

  const close = () => setOpen(null)
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const themeLabel = theme === 'dark' ? 'Use light theme' : 'Use dark theme'

  const barLink = (href, label, icon) => (
    <Link href={href} aria-current={pathname === href ? 'page' : undefined} className="flex min-h-12 items-center justify-center rounded-control">
      <BarItem icon={icon} label={label} active={pathname === href} />
    </Link>
  )

  return (
    <>
      {/* Desktop menu */}
      <nav aria-label="Main" className="fixed inset-y-0 left-0 z-40 hidden w-56 flex-col overflow-y-auto p-4 lg:flex">
        <Link href="/" className="mb-5 rounded-control px-3 py-3" aria-label="Budget PKR, overview">
          <Logo />
        </Link>
        <div className="flex-1 space-y-1">
          {links.map(link => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? 'page' : undefined}
              className={cn(
                'block rounded-xl px-3 py-2.5 text-[15px]',
                pathname === link.href ? 'bg-card font-semibold' : 'font-medium text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              {link.name}
            </Link>
          ))}
        </div>
        <div className="mt-6 space-y-1">
          <p className="truncate px-3 text-sm text-muted-foreground" title={user.email}>{user.email}</p>
          <button type="button" onClick={toggleTheme} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[15px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
            <ThemeIcon className="h-4 w-4" aria-hidden="true" />
            {themeLabel}
          </button>
          <button type="button" onClick={signOut} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[15px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </nav>

      {/* Phone and tablet bar */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid h-20 max-w-lg grid-cols-5 items-center px-1">
          {barLink('/', 'Overview', House)}
          {barLink('/expenses', 'Expenses', ReceiptText)}
          <button
            type="button"
            aria-label="Add transaction"
            onClick={() => setOpen('add')}
            className="flex h-14 w-14 items-center justify-center justify-self-center rounded-[20px] bg-highlight text-highlight-foreground"
          >
            <Plus className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
          </button>
          {barLink('/loans', 'Loans', HandCoins)}
          <button type="button" onClick={() => setOpen('more')} aria-haspopup="dialog" className="flex min-h-12 items-center justify-center rounded-control">
            <BarItem icon={Menu} label="More" active={moreLinks.some(link => link.href === pathname)} />
          </button>
        </div>
      </nav>

      {open === 'add' && <QuickAddTransaction onClose={close} />}

      {open === 'more' && (
        <Dialog title="More" description={user.email} onClose={close}>
          <div className="-mx-2 mb-5">
            {moreLinks.map(link => (
              <Link
                key={link.href}
                href={link.href}
                onClick={close}
                aria-current={pathname === link.href ? 'page' : undefined}
                className={cn('block rounded-xl px-3 py-3 text-base', pathname === link.href ? 'bg-accent font-semibold' : 'font-medium')}
              >
                {link.name}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 [&>*]:flex-1">
            <Button variant="outline" onClick={toggleTheme}>
              <ThemeIcon className="h-4 w-4" aria-hidden="true" />
              {themeLabel}
            </Button>
            <Button variant="outline" onClick={signOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
