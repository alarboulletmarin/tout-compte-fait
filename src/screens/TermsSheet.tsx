import { useId, useState } from 'react'
import { at } from '../domain/at'
import { monthContent } from '../domain/history'
import { addMonths, changeTerms, chargesIn } from '../domain/schedule'
import { computeSplit } from '../domain/split'
import type { Charge } from '../domain/types'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Amounts } from '../ui/Amounts'
import { Impact } from '../ui/Impact'
import { Sheet } from '../ui/Sheet'
import { useNames } from './common'

/** Au-delà d'un an, un changement ne se prévoit pas encore. */
const MONTHS_AHEAD = 12

/**
 * Une charge change de montant, de fréquence ou de compte : à partir de quel mois ?
 * Le mois prochain est proposé d'abord, pour ne pas toucher à des virements déjà faits.
 */
export function TermsSheet(props: {
  before: Charge
  after: Charge
  onClose: () => void
  onConfirm: (from: string) => void
}) {
  const { t, euros, month: monthLabel, monthName, monthNameTitle } = useI18n()
  const { all, month } = useStore()
  const names = useNames()
  const selectId = useId()
  const next = addMonths(month, 1)
  const [from, setFrom] = useState(next)
  // « Plus tard » reste choisi même si la liste revient sur un mois proche
  const [later, setLater] = useState(false)
  const { before, after } = props
  const price = before.amount !== after.amount

  const content = monthContent(all, from)
  const changed = all.charges.map((c) =>
    c.id === after.id ? changeTerms(c, after, from > month ? from : null) : c,
  )
  const old = computeSplit(content.household, content.charges)
  const now = computeSplit(content.household, chargesIn(changed, from))
  const done = all.household.members.flatMap((m, i) => {
    const mark = all.history[month]?.done?.[m.id]
    return mark ? [t.terms.alreadyDone(at(names, i), euros(mark.amount), monthName(month))] : []
  })
  const note =
    from > month
      ? t.terms.laterNote(before.label)
      : done.length > 0
        ? done.join(' ')
        : t.terms.nowNote

  const pick = (value: string, isLater: boolean) => () => {
    setFrom(value)
    setLater(isLater)
  }

  return (
    <Sheet open onClose={props.onClose} labelledBy="terms-title">
      <div className="stack stack--6">
        <h2 id="terms-title" className="sheet__title">
          <Amounts>
            {price
              ? t.terms.titleAmount(after.label, euros(after.amount))
              : t.terms.title(after.label)}
          </Amounts>
        </h2>
        <p className="sheet__text">
          <Amounts>{price ? t.terms.insteadOf(euros(before.amount)) : t.terms.question}</Amounts>
        </p>
      </div>
      <div className="segmented">
        {[month, next].map((m) => (
          <button
            key={m}
            type="button"
            className="segment"
            aria-pressed={!later && from === m}
            onClick={pick(m, false)}
          >
            {monthNameTitle(m)}
          </button>
        ))}
        <button
          type="button"
          className="segment"
          aria-pressed={later}
          onClick={pick(addMonths(month, 2), true)}
        >
          {t.terms.later}
        </button>
      </div>
      {later && (
        <div className="field">
          <label htmlFor={selectId} className="field__label">
            {t.terms.firstMonth}
          </label>
          <select
            id={selectId}
            className="input select"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          >
            {Array.from({ length: MONTHS_AHEAD - 1 }, (_, i) => addMonths(month, i + 2)).map(
              (m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ),
            )}
          </select>
        </div>
      )}
      <Impact
        title={t.terms.impact(monthName(from))}
        rows={names.map((name, who) => ({
          who,
          name,
          before: at(old.toJoint, who),
          after: at(now.toJoint, who),
        }))}
      />
      <p className="terms__note" aria-live="polite">
        <Amounts>{note}</Amounts>
      </p>
      <div className="stack stack--8">
        <button
          type="button"
          className="button button--primary"
          onClick={() => props.onConfirm(from)}
        >
          {t.terms.confirm(monthName(from))}
        </button>
        <button type="button" className="button-plain" onClick={props.onClose}>
          {t.terms.cancel}
        </button>
      </div>
    </Sheet>
  )
}
