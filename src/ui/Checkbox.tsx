import type { ReactNode } from 'react'
import { CheckIcon } from './icons'

/** Case à cocher : bouton à bascule, comme à l'onboarding. La coche se voit, sans compter sur la couleur. */
export function Checkbox(props: {
  checked: boolean
  onChange: (checked: boolean) => void
  hint?: string
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={props.checked}
      className="check"
      disabled={props.disabled}
      onClick={() => props.onChange(!props.checked)}
    >
      <span className="checkbox" aria-hidden="true">
        {props.checked && <CheckIcon />}
      </span>
      <span className="stack">
        <span className="check__label">{props.children}</span>
        {props.hint && <span className="caption">{props.hint}</span>}
      </span>
    </button>
  )
}
