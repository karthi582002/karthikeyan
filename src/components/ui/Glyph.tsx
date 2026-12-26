/** The mark: two streams meet in one ring. */
export function Glyph({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 38 24" fill="none" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M1.5 3C13 3 13 12 21 12" stroke="#55c7e8" />
      <path d="M1.5 21C13 21 13 12 21 12" stroke="#a99bff" />
      <path d="M1.5 12H14" stroke="#3b82f6" />
      <circle cx="28.5" cy="12" r="7.5" stroke="currentColor" />
    </svg>
  )
}
