import { Fragment } from 'react'
import { splitAmounts } from '../i18n/format'

/** Une phrase dont les montants passent en Martian Mono. */
export function Amounts({ children }: { children: string }) {
  return splitAmounts(children).map((part, i) => (
    <Fragment key={i}>{i % 2 ? <span className="num">{part}</span> : part}</Fragment>
  ))
}
