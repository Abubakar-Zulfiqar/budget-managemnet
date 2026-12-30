'use client'

import { forwardRef } from 'react'
import DatePicker from 'react-datepicker'
import { Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import { controlStyles } from '@/components/ui/input'

import 'react-datepicker/dist/react-datepicker.css'

const DatePickerInput = forwardRef(({ value, onClick, placeholder, className, ...props }, ref) => (
    <div className="relative">
        <input
            ref={ref}
            value={value || ''}
            onClick={onClick}
            placeholder={placeholder}
            inputMode="none"
            className={cn(
                controlStyles,
                "pr-10",
                className
            )}
            {...props}
        />
        <Calendar className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
    </div>
))

DatePickerInput.displayName = 'DatePickerInput'

export function DatePickerComponent({
    selected,
    onChange,
    placeholder = "Select date",
    className,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    ...props
}) {
    return (
        <div className="relative">
            <DatePicker
                selected={selected}
                onChange={onChange}
                customInput={<DatePickerInput placeholder={placeholder} className={className} />}
                dateFormat="d MMM yyyy"
                showPopperArrow={false}
                popperProps={{ strategy: 'fixed' }}
                className="w-full"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
                autoComplete="off"
                ariaInvalid={ariaInvalid}
                ariaDescribedBy={ariaDescribedBy}
                {...props}
            />
        </div>
    )
}
