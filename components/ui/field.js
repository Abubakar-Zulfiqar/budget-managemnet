import { cloneElement } from "react"
import { Label } from "@/components/ui/label"

/**
 * A labelled form control with its error message.
 * The single child is the control; it receives the id and error attributes.
 */
export function Field({ id, label, error, action, children }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {action}
      </div>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? `${id}-error` : undefined,
      })}
      {error && <p id={`${id}-error`} className="text-sm text-destructive">{error.message}</p>}
    </div>
  )
}
