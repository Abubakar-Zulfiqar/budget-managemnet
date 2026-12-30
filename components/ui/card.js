import { cn } from "@/lib/utils"

export function Card({ as: Element = "div", className, ...props }) {
  return <Element className={cn("rounded-card bg-card p-5 text-card-foreground sm:p-6", className)} {...props} />
}
