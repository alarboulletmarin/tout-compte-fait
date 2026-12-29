import { Fragment } from 'react'
import { compareMonths, monthContent, type ChargeField } from '../domain/history'
import { addMonths } from '../domain/schedule'
import { monthlyAmount } from '../domain/split'
import type { Charge } from '../domain/types'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { ArrowRightIcon } from '../ui/icons'
import { monthRange } from './months'

/** Le mois affiché et celui d'avant, chacun avec ce qui y comptait ; null pour le premier mois. */
function useMonths() {
  const { all, month, today } = useStore()
  const previousMonth = addMonths(month, -1)
  if (previousMonth < monthRange(all, today).first) return null
  const previous = monthContent(all, previousMonth)
  return { previousMonth, diff: compareMonths(previous, monthContent(all, month)) }
}

/** « 2 changements depuis décembre », ou null si rien n'a changé. */
// eslint-disable-next-line react-refresh/only-export-components
export function useChanges(): string | null {
  const { t, monthName } = useI18n()
  const months = useMonths()
  if (!months) return null
  const { added, removed, changed } = months.diff
  const n = added.length + removed.length + changed.length
  return n === 0 ? null : t.month.changes(n, monthName(months.previousMonth))
}

/** Ce qui a changé dans les charges depuis le mois précédent. */
export function Comparison() {
  const { t, euros, month: monthName } = useI18n()
  const months = useMonths()
  if (!months) return null
  const { totalDelta, added, removed, changed } = months.diff
  const c = t.compare
  const unchanged = added.length + removed.length + changed.length === 0

  return (
    <section className="card card--large stack stack--12" aria-labelledby="compare-title">
      <h2 id="compare-title" className="member-title">
        {c.title(monthName(months.previousMonth))}
      </h2>
      <div className="between between--baseline detail__line">
        <span>{c.total}</span>
        <span className="num compare__delta">
          {totalDelta === 0
            ? c.same
            : `${totalDelta > 0 ? '+' : '−'}\u00a0${euros(Math.abs(totalDelta))}`}
        </span>
      </div>
      {unchanged && <p className="caption-13">{c.nothing}</p>}
      <ChargeGroup title={c.added} sign="+" charges={added} />
      <ChargeGroup title={c.removed} sign="−" charges={removed} />
      {changed.length > 0 && (
        <div className="stack stack--8">
          <div className="caption">{c.changed}</div>
          {changed.map(({ before, after, fields }) => (
            <div key={after.id} className="stack stack--4">
              <div className="between detail__line">
                <span>{after.label}</span>
                <span className="num compare__amounts">
                  {monthlyAmount(before) !== monthlyAmount(after) && (
                    <Fragment>
                      {euros(monthlyAmount(before))}
                      <ArrowRightIcon />
                      <span className="visually-hidden">{c.becomes}</span>
                    </Fragment>
                  )}
                  {euros(monthlyAmount(after))}
                </span>
              </div>
              <div className="caption">
                {c.changedFields(fields.map((f) => c.fields[FIELD_NAME[f]]))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/** Le nom d'un champ de charge dans les messages. */
const FIELD_NAME = {
  label: 'label',
  amount: 'amount',
  frequency: 'frequency',
  paidFrom: 'account',
  categoryId: 'category',
} as const satisfies Record<ChargeField, string>

function ChargeGroup(props: { title: string; sign: '+' | '−'; charges: readonly Charge[] }) {
  const { euros } = useI18n()
  if (props.charges.length === 0) return null
  return (
    <div className="stack stack--8">
      <div className="caption">{props.title}</div>
      {props.charges.map((c) => (
        <div key={c.id} className="between detail__line">
          <span>
            {props.sign} {c.label}
          </span>
          <span className="num">{euros(monthlyAmount(c))}</span>
        </div>
      ))}
    </div>
  )
}
