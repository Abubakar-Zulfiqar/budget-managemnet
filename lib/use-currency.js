import { useAuth } from '@/contexts/AuthContext'
import { formatMoney, getDecimals, getUserCurrency } from '@/lib/currency'

/** The signed-in user's currency and a formatter for it */
export function useCurrency() {
  const { user } = useAuth()
  const currency = getUserCurrency(user)
  return {
    currency,
    decimals: getDecimals(currency),
    formatCurrency: (amount) => formatMoney(amount, currency),
  }
}
