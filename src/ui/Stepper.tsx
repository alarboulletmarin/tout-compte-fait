import type { ReactNode } from 'react'
import { Link } from 'wouter'
import { ChevronIcon, ChevronLeftIcon } from './icons'

/** Titre de période, avec les liens vers la précédente et la suivante (null : on est au bout). */
export function Stepper(props: {
  title: string
  status?: string
  previous: { href: string | null; label: string }
  next: { href: string | null; label: string }
}) {
  return (
    <div className="stepper">
      <div aria-live="polite">
        <h1 className="stepper__title">{props.title}</h1>
        {props.status && <p className="caption-13">{props.status}</p>}
      </div>
      <div className="stepper__buttons">
        <Step {...props.previous}>
          <ChevronLeftIcon />
        </Step>
        <Step {...props.next}>
          <ChevronIcon size={20} />
        </Step>
      </div>
    </div>
  )
}

function Step(props: { href: string | null; label: string; children: ReactNode }) {
  if (props.href === null) {
    return (
      <button type="button" className="stepper__button" aria-label={props.label} disabled>
        {props.children}
      </button>
    )
  }
  return (
    <Link href={props.href} className="stepper__button" aria-label={props.label}>
      {props.children}
    </Link>
  )
}
