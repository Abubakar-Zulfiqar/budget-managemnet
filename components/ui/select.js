import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { controlStyles } from "@/components/ui/input"

const Select = React.forwardRef(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select ref={ref} className={cn(controlStyles, "appearance-none pr-10", className)} {...props}>
      {children}
    </select>
    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
  </div>
))
Select.displayName = "Select"

export { Select }
