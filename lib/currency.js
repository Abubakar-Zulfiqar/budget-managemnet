// Currencies a user can pick, sorted by name with the default first.
// Amounts are stored as DECIMAL(10,2), so currencies whose everyday amounts
// pass 99,999,999 (Indonesian rupiah, Vietnamese dong) are left out.
export const DEFAULT_CURRENCY = 'PKR'

const names = {
  PKR: 'Pakistani rupee',
  AFN: 'Afghan afghani',
  AUD: 'Australian dollar',
  BHD: 'Bahraini dinar',
  BDT: 'Bangladeshi taka',
  BRL: 'Brazilian real',
  GBP: 'British pound',
  CAD: 'Canadian dollar',
  CNY: 'Chinese yuan',
  DKK: 'Danish krone',
  EGP: 'Egyptian pound',
  EUR: 'Euro',
  HKD: 'Hong Kong dollar',
  INR: 'Indian rupee',
  JPY: 'Japanese yen',
  KES: 'Kenyan shilling',
  KWD: 'Kuwaiti dinar',
  MYR: 'Malaysian ringgit',
  MXN: 'Mexican peso',
  NPR: 'Nepalese rupee',
  NZD: 'New Zealand dollar',
  NGN: 'Nigerian naira',
  NOK: 'Norwegian krone',
  OMR: 'Omani rial',
  PHP: 'Philippine peso',
  PLN: 'Polish zloty',
  QAR: 'Qatari riyal',
  SAR: 'Saudi riyal',
  SGD: 'Singapore dollar',
  ZAR: 'South African rand',
  KRW: 'South Korean won',
  LKR: 'Sri Lankan rupee',
  SEK: 'Swedish krona',
  CHF: 'Swiss franc',
  THB: 'Thai baht',
  TRY: 'Turkish lira',
  AED: 'UAE dirham',
  USD: 'US dollar',
}

export const CURRENCIES = Object.entries(names).map(([code, name]) => ({ code, name }))

/** The user's saved currency, or the default for accounts without a valid one */
export function getUserCurrency(user) {
  const saved = user?.user_metadata?.currency
  return Object.hasOwn(names, saved ?? '') ? saved : DEFAULT_CURRENCY
}

// Shown in whole units because the smaller coins are not used day to day
const wholeOnly = ['PKR', 'JPY', 'KRW']

export function getDecimals(currency) {
  return wholeOnly.includes(currency) ? 0 : 2
}

/** "Rs 5,493", "$5,493", "$54.90" */
export function formatMoney(amount, currency) {
  const decimals = getDecimals(currency)
  const value = Number(Number(amount).toFixed(decimals))
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: Number.isInteger(value) ? 0 : decimals,
    maximumFractionDigits: decimals,
  }).format(value || 0) // "|| 0" turns -0 into 0
}
