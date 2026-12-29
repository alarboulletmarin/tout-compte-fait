import { addMonths, dayIn, dayNumber, isDay, monthOfDay, startsAfter } from '../domain/schedule'
import type { ChargeTerms, Day } from '../domain/types'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Amounts } from '../ui/Amounts'
import { CloseIcon, MonthIcon } from '../ui/icons'

/**
 * Le prochain prélèvement : une seule date, dont l'app déduit les suivantes et l'écrit dessous.
 * Le champ natif, transparent, couvre un texte dans la langue de l'app : son format suivrait
 * sinon celle du navigateur.
 */
export function DateField(props: {
  id: string
  value: Day | ''
  onChange: (value: Day | '') => void
  /** La charge telle qu'elle serait enregistrée, pour dire dès quand elle compte. */
  terms: ChargeTerms
  /** Ce qui manquera sur le joint la première fois, en centimes. */
  shortfall: number
}) {
  const { t, day, euros, month: monthLabel } = useI18n()
  const { month } = useStore()
  const { id, value, terms } = props
  const start = startsAfter(terms, month)

  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {t.form.next}
      </label>
      <div className="input date-field">
        <span className={value ? undefined : 'date-field__empty'} aria-hidden="true">
          {value ? day(value, 'full') : t.form.pickDate}
        </span>
        <MonthIcon size={20} />
        <input
          id={id}
          type="date"
          className="date-field__input"
          value={value}
          onChange={(e) => {
            const next = e.target.value
            if (next === '' || isDay(next)) props.onChange(next)
          }}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker()
            } catch {
              // Pas de sélecteur à ouvrir : le champ garde sa saisie au clavier
            }
          }}
          aria-describedby={`${id}-then`}
        />
        {value && (
          <button
            type="button"
            className="icon-button date-field__clear"
            aria-label={t.form.clearDate}
            onClick={() => props.onChange('')}
          >
            <CloseIcon />
          </button>
        )}
      </div>
      <p id={`${id}-then`} className="caption-13 date-field__then">
        {value ? <Then value={value} terms={terms} /> : t.form.noDate}
        {value && start && ` ${t.form.startsIn(monthLabel(start))}`}
        {value && !start && props.shortfall > 0 && (
          <>
            {' '}
            <Amounts>{t.form.shortfall(euros(props.shortfall))}</Amounts>
          </>
        )}
      </p>
    </div>
  )
}

function Then({ value, terms }: { value: Day; terms: ChargeTerms }) {
  const { t, day } = useI18n()
  const n = dayNumber(value)
  if (terms.frequency === 'monthly') return t.form.thenMonthly(n)
  if (terms.frequency === 'yearly') return t.form.thenYearly(day(value))
  return t.form.thenQuarterly([3, 6, 9].map((i) => day(dayIn(addMonths(monthOfDay(value), i), n))))
}
