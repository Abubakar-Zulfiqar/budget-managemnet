import * as React from "react"
import { cn } from "@/lib/utils"

// Shared by the text input, select and date picker. 16px text stops iPhones zooming in.
export const controlStyles =
  "h-11 w-full rounded-control border border-input bg-card px-3.5 text-base text-foreground placeholder:text-muted-foreground aria-invalid:border-destructive disabled:cursor-not-allowed disabled:border-border disabled:bg-muted disabled:text-muted-foreground md:text-[15px]"

const Input = React.forwardRef(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(controlStyles, className)} {...props} />
))
Input.displayName = "Input"

export { Input }
