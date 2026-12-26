import type { ReactNode } from 'react'
import { useSound } from '../../hooks/useSound'
import type { StageKey } from '../../hooks/useStageKeys'

/** A keycap. It goes down with the real key. Hidden on touch screens, which have no keys to press. */
export const Key = ({ children, down = false }: { children: ReactNode; down?: boolean }) => <kbd className="key" data-down={down} aria-hidden="true">{children}</kbd>

/**
 * The bar under a 3D section: which keys do what, sound, the main action, and a
 * way past the section for anyone in a hurry.
 */
export function Controls({ down, turn, action, onAction, onTurn, onSound, skipTo, skipLabel }: {
  down: StageKey | null; turn: string; action: string; onAction: () => void; onTurn: (way: -1 | 0 | 1) => void; onSound: () => void; skipTo?: string; skipLabel: string
}) {
  const sound = useSound()
  const hold = (way: -1 | 1) => ({
    onPointerDown: () => onTurn(way), onPointerUp: () => onTurn(0), onPointerLeave: () => onTurn(0), onPointerCancel: () => onTurn(0),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  })
  return (
    <div className="controls">
      {skipTo && <a className="controls-skip" href={skipTo} aria-label={skipLabel}>Skip</a>}
      <span className="controls-turn">
        <button className="key" data-down={down === 'left'} aria-label={`${turn} left`} aria-keyshortcuts="ArrowLeft" {...hold(-1)}><Arrow /></button>
        <button className="key" data-down={down === 'right'} aria-label={`${turn} right`} aria-keyshortcuts="ArrowRight" {...hold(1)}><Arrow right /></button>
        <span aria-hidden="true">{turn}</span>
      </span>
      <button className="controls-sound" aria-pressed={sound} aria-label="Sound" aria-keyshortcuts="M" onClick={onSound}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z" />{sound ? <path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" /> : <path d="m16 9.6 4.8 4.8m0-4.8L16 14.4" />}</svg>
        <span className="controls-word">Sound {sound ? 'on' : 'off'}</span><Key down={down === 'sound'}>M</Key>
      </button>
      <button className="controls-go" aria-keyshortcuts="Enter" onClick={onAction}>{action}<Key down={down === 'enter'}>Enter</Key></button>
    </div>
  )
}

const Arrow = ({ right = false }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={right ? 'M5 12h13m-5.5-6 6 6-6 6' : 'M19 12H6m5.5-6-6 6 6 6'} /></svg>
