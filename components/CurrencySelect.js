import { forwardRef } from 'react'
import { Select } from '@/components/ui/select'
import { CURRENCIES } from '@/lib/currency'

const CurrencySelect = forwardRef((props, ref) => (
  <Select ref={ref} {...props}>
    {CURRENCIES.map(({ code, name }) => (
      <option key={code} value={code}>{name} ({code})</option>
    ))}
  </Select>
))
CurrencySelect.displayName = 'CurrencySelect'

export default CurrencySelect
