import { Fragment } from 'react'
import { Link } from 'wouter'
import { dayNumber, fallsIn, monthOfDay, reserveIn, totalOf, type Fall } from '../domain/schedule'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Amounts } from '../ui/Amounts'
import { ArrowRightIcon, CheckIcon, InfoIcon } from '../ui/icons'
import { Shape } from '../ui/Shape'
import { useAccounts } from './common'

/** Ce qui est prélevé dans le mois affiché, jour par jour, et ce qui est mis de côté pour plus tard. */
export function Falls() {
  const { t, euros, day, monthName } = useI18n()
  const { charges, month, today } = useStore()
  const accounts = useAccounts()
  const now = monthOfDay(today)
  const falls = fallsIn(charges, month)
  const passed = (f: Fall) => month < now || (month === now && f.day !== null && f.day < today)
  // Le repère « Aujourd'hui » se place avant le premier prélèvement à venir
  const dated = falls.filter((f) => f.day !== null).length
  const marker = month === now && dated > 0 ? falls.findIndex((f) => !passed(f)) : -1
  const undated = charges.filter((c) => !c.due).length
  const used = accounts.filter((a) => falls.some((f) => f.charge.paidFrom === a.ref))
  const separator = (
    <li className="falls__today" key="today">
      {t.month.today(day(today, 'weekday'))}
    </li>
  )

  return (
    <section className="stack stack--10" aria-labelledby="falls-title">
      <div className="between between--baseline">
        <h2 id="falls-title" className="lead">
          {t.month.falls(monthName(month))}
        </h2>
        <span className="num falls__total">{euros(totalOf(falls))}</span>
      </div>
      {falls.length === 0 ? (
        <p className="caption-13">{t.month.nothingFalls}</p>
      ) : (
        <>
          <ul className="falls">
            {falls.map((fall, i) => {
              const { charge } = fall
              const account = accounts.find((a) => a.ref === charge.paidFrom)
              return (
                <Fragment key={charge.id}>
                  {i === marker && separator}
                  <li className={`fall${passed(fall) ? ' fall--passed' : ''}`}>
                    <span className="fall__day">{fall.day ? dayNumber(fall.day) : '–'}</span>
                    <span className="fall__account">
                      <Shape of={account?.who ?? 'joint'} />
                      <span className="visually-hidden">{account?.name || t.charges.joint}</span>
                    </span>
                    <span className="fall__label">
                      {charge.label}
                      {charge.frequency !== 'monthly' && (
                        <span className="caption">{t.charges.every[charge.frequency]}</span>
                      )}
                      {fall.day === null && (
                        <span className="visually-hidden"> ({t.month.noDay})</span>
                      )}
                    </span>
                    {passed(fall) && (
                      <>
                        <CheckIcon />
                        <span className="visually-hidden">{t.month.passed}</span>
                      </>
                    )}
                    <span className="num fall__amount">{euros(charge.amount)}</span>
                  </li>
                </Fragment>
              )
            })}
            {marker === -1 && month === now && dated > 0 && separator}
          </ul>
          <ul className="falls-legend" aria-hidden="true">
            {used.map((a) => (
              <li key={a.ref}>
                <Shape of={a.who} />
                {a.name || t.charges.joint}
              </li>
            ))}
          </ul>
        </>
      )}
      {month === now && undated > 0 && (
        <Link href="/dates" className="link-row">
          <span>{t.month.undated(undated)}</span>
          <ArrowRightIcon />
        </Link>
      )}
      <ReserveNote />
    </section>
  )
}

/** Pourquoi les virements ne bougent pas quand une charge trimestrielle ou annuelle tombe. */
function ReserveNote() {
  const { t, euros, monthName } = useI18n()
  const { all, charges, month } = useStore()
  const { falling, waiting, waitingAmount } = reserveIn(all, charges, month)

  const lines: string[] = []
  const ready = falling.filter((f) => f.saved >= f.charge.amount)
  if (ready.length > 0) {
    lines.push(
      t.month.fallsReady(ready.map(({ charge }) => `${charge.label}, ${euros(charge.amount)}`)),
    )
  }
  for (const { charge, saved, since } of falling) {
    if (saved >= charge.amount) continue
    const missing = euros(charge.amount - saved)
    lines.push(t.month.fallsShort(charge.label, euros(saved), monthName(since), missing))
  }
  if (falling.length === 0 && waiting.length > 0) {
    const items = waiting.map(({ charge, next }) =>
      t.month.waitingItem(charge.label, next && monthName(next)),
    )
    lines.push(t.month.waiting(euros(waitingAmount), items))
  }
  if (lines.length === 0) return null
  return (
    <div className="aside">
      <InfoIcon />
      <div className="stack stack--6">
        {lines.map((line) => (
          <p key={line}>
            <Amounts>{line}</Amounts>
          </p>
        ))}
      </div>
    </div>
  )
}
