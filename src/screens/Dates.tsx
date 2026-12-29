import { useState } from 'react'
import { Link, Redirect } from 'wouter'
import {
  addMonths,
  anchorDayOfMonth,
  anchorPast,
  dayIn,
  monthOfDay,
  withDue,
} from '../domain/schedule'
import type { Charge, Day } from '../domain/types'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { FormHeader } from '../ui/Screens'

interface Entry {
  day: string
  /** « AAAA-MM » du prochain prélèvement ; sans objet pour une charge mensuelle. */
  month: string
}

/** Dater d'un coup les charges sans date : un jour suffit, plus le mois quand elle n'est pas mensuelle. */
export function Dates() {
  const { t } = useI18n()
  const { data, today, update } = useStore()
  // La liste reste la même pendant la saisie : une charge datée ne disparaît pas sous les doigts
  const [ids] = useState(() => new Set(data.charges.filter((c) => !c.due).map((c) => c.id)))
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const charges = data.charges.filter((c) => ids.has(c.id))
  const left = charges.filter((c) => !c.due).length

  if (ids.size === 0) return <Redirect to="/" replace />

  /** Enregistré à la frappe, comme le foyer : quitter l'écran ne perd rien. */
  function enter(charge: Charge, patch: Partial<Entry>) {
    const entry = { day: '', month: '', ...entries[charge.id], ...patch }
    setEntries((all) => ({ ...all, [charge.id]: entry }))
    const due = dueFrom(charge, entry, today)
    update((d) => ({
      ...d,
      charges: d.charges.map((c) => (c.id === charge.id ? withDue(c, due) : c)),
    }))
  }

  return (
    <div className="screen charge-form">
      <FormHeader title={t.dates.title} close="/" />
      <main className="charge-form__body">
        <div className="dates">
          <p className="dates__intro">{t.dates.intro}</p>
          <ul className="rows">
            {charges.map((charge) => (
              <li key={charge.id}>
                <DateRow
                  charge={charge}
                  entry={entries[charge.id]}
                  onChange={(patch) => enter(charge, patch)}
                />
              </li>
            ))}
          </ul>
        </div>
        <div className="charge-form__foot charge-form__foot--edit">
          <p className="caption-13" aria-live="polite">
            {t.dates.left(left)}
          </p>
          <Link href="/" className="button button--primary">
            {t.dates.finish}
          </Link>
          {left === charges.length && left > 0 && (
            <Link href="/" className="button-link">
              {t.dates.later}
            </Link>
          )}
        </div>
      </main>
    </div>
  )
}

function dueFrom(charge: Charge, entry: Entry, today: Day): Day | undefined {
  const day = Number(entry.day)
  if (!day) return undefined
  if (charge.frequency === 'monthly') return anchorDayOfMonth(day, today)
  return entry.month ? anchorPast(dayIn(entry.month, day), charge.frequency, today) : undefined
}

function DateRow(props: {
  charge: Charge
  entry: Entry | undefined
  onChange: (patch: Partial<Entry>) => void
}) {
  const { t, monthName } = useI18n()
  const { today } = useStore()
  const { charge, entry } = props
  const now = monthOfDay(today)

  return (
    <div className="date-row">
      <span className="row__text">
        <span className="row__title">{charge.label}</span>
        <span className="row__sub">{t.charges.every[charge.frequency]}</span>
      </span>
      <span className="date-row__fields">
        <span aria-hidden="true" className="caption-13">
          {t.dates.on}
        </span>
        <input
          className="input date-row__day"
          aria-label={t.dates.dayOf(charge.label)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          placeholder="–"
          value={entry?.day ?? ''}
          onChange={(e) => {
            const n = Math.min(31, Number(e.target.value.replace(/\D/g, '')))
            props.onChange({ day: n ? String(n) : '' })
          }}
        />
        {charge.frequency !== 'monthly' && (
          <select
            className="input select date-row__month"
            aria-label={t.dates.monthOf(charge.label)}
            value={entry?.month ?? ''}
            onChange={(e) => props.onChange({ month: e.target.value })}
          >
            <option value="">{t.dates.month}</option>
            {Array.from({ length: charge.frequency === 'yearly' ? 12 : 4 }, (_, i) =>
              addMonths(now, i),
            ).map((m) => (
              <option key={m} value={m}>
                {monthName(m, 'short')}
              </option>
            ))}
          </select>
        )}
      </span>
    </div>
  )
}
