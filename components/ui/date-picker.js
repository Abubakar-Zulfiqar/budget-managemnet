'use client'

import { forwardRef } from 'react'
import DatePicker from 'react-datepicker'
import { Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'

import 'react-datepicker/dist/react-datepicker.css'

const DatePickerInput = forwardRef(({ value, onClick, placeholder, className, ...props }, ref) => (
    <div className="relative">
        <input
            ref={ref}
            value={value || ''}
            onClick={onClick}
            placeholder={placeholder}
            readOnly
            className={cn(
                "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                className
            )}
            {...props}
        />
        <Calendar className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground dark:text-foreground/80 hover:text-foreground pointer-events-none" />
    </div>
))

DatePickerInput.displayName = 'DatePickerInput'

export function DatePickerComponent({
    selected,
    onChange,
    placeholder = "Select date",
    className,
    ...props
}) {
    return (
        <div className="relative">
            <DatePicker
                selected={selected}
                onChange={onChange}
                customInput={<DatePickerInput placeholder={placeholder} className={className} />}
                dateFormat="MM/dd/yyyy"
                showPopperArrow={false}
                popperClassName="react-datepicker-popper"
                className="w-full"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
                autoComplete="off"
                {...props}
            />
        </div>
    )
}
