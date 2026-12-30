// Keep the shapes the same as app/icon.svg
export function LogoMark({ size = 34, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="9" fill="#0E4A4B" />
      <circle cx="15" cy="17" r="10.5" fill="#EDF3F1" />
      <circle cx="18.6" cy="13.6" r="8.6" fill="#0E4A4B" />
      <circle cx="19.6" cy="12.6" r="5" fill="#F5AE3D" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
      <LogoMark />
      Budget PKR
    </span>
  )
}
