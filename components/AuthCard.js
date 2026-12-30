import { Card } from '@/components/ui/card'
import { Logo } from '@/components/Logo'

/** The page frame shared by sign in, sign up and password reset */
export default function AuthCard({ title, description, children }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-7 p-4">
      <Logo />
      <Card className="w-full max-w-md rounded-panel p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 mb-6 text-[15px] text-muted-foreground">{description}</p>
        {children}
      </Card>
    </main>
  )
}

export function FormMessage({ children }) {
  return <p role="status" className="rounded-control bg-muted p-3.5 text-[15px]">{children}</p>
}

export function FormError({ children }) {
  return <p role="alert" className="rounded-control bg-destructive/10 p-3.5 text-[15px] text-destructive">{children}</p>
}
