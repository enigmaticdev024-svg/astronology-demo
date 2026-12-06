export default function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="18" fill="none" stroke="#d4af6a" strokeWidth="1.2" />
      <circle cx="20" cy="20" r="12" fill="none" stroke="#d4af6a" strokeWidth="0.6" strokeDasharray="2 2" />
      <path d="M20 6 L22.2 17.8 L34 20 L22.2 22.2 L20 34 L17.8 22.2 L6 20 L17.8 17.8 Z" fill="#ecd6a6" />
    </svg>
  )
}
