import { useState, type AnchorHTMLAttributes } from 'react'
import { profile } from '../../data/profile'

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: 'solid' | 'line' | 'small' }

export function Button({ variant = 'solid', className = '', children, ...rest }: Props) {
  return <a className={`btn btn-${variant} ${className}`} {...rest}><span>{children}</span></a>
}

/** The hosted preview cannot serve downloads, so it says so instead of failing silently. */
const IS_PREVIEW = import.meta.env.MODE === 'hosted'

export function ResumeButton({ variant = 'line', label = 'Download resume' }: { variant?: Props['variant']; label?: string }) {
  const [note, setNote] = useState(false)
  if (!IS_PREVIEW) return <Button variant={variant} href={profile.resume} download="Karthikeyan_M_Resume.pdf">{label}</Button>
  return (
    <Button variant={variant} href="#contact" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setNote(true) }}>
      <span role="status">{note ? 'Works on the live site' : label}</span>
    </Button>
  )
}
