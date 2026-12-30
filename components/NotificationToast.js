'use client'

import { useEffect, useState } from 'react'
import { useNotification } from '@/contexts/NotificationContext'
import { Button } from '@/components/ui/button'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const iconMap = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info
}

const colorMap = {
  success: 'text-positive',
  error: 'text-destructive',
  warning: 'text-destructive',
  info: 'text-chart'
}

export default function NotificationToast() {
  const { notifications, removeNotification } = useNotification()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <div className="fixed inset-x-4 top-4 z-[70] flex flex-col items-end gap-2 sm:left-auto">
      {notifications.map((notification) => {
        const Icon = iconMap[notification.type]
        return (
          <div
            key={notification.id}
            role={notification.type === 'error' ? 'alert' : 'status'}
            className="w-full rounded-card border bg-card p-4 text-card-foreground shadow-[0_12px_32px_rgb(6_30_30/0.22)] sm:w-96"
          >
            <div className="flex items-start">
              <Icon className={cn('mt-0.5 mr-3 h-5 w-5 shrink-0', colorMap[notification.type])} />
              <div className="flex-1 min-w-0">
                {notification.title && (
                  <p className="text-[15px] font-semibold">{notification.title}</p>
                )}
                <p className="text-sm text-muted-foreground">{notification.message}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Dismiss"
                className="-my-2 -mr-2 ml-2 shrink-0"
                onClick={() => removeNotification(notification.id)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

