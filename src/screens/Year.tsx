import { Link, Redirect } from 'wouter'
import { monthContent } from '../domain/history'
import { addMonths, fallsIn, monthOfDay, totalOf } from '../domain/schedule'
import { computeSplit } from '../domain/split'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Amounts } from '../ui/Amounts'
import { ArrowRightIcon, ChevronIcon } from '../ui/icons'
import { TabScreen } from '../ui/Screens'
import { Stepper } from '../ui/Stepper'
import { monthHref, monthRange } from './months'

/** L'année : ce qu'on vire chaque mois, et ce qui tombe mois par mois. */
export function Year(props: { year?: string }) {
  const { t, euros, monthName, monthNameTitle } = useI18n()
  const { data, today } = useStore()
  const { first, last } = monthRange(data, today)
  const now = monthOfDay(today)
  const year = props.year ?? now.slice(0, 4)
  if (!/^\d{4}$/.test(year) || year < first.slice(0, 4) || year > last.slice(0, 4)) {
    return <Redirect to="/year" replace />
  }
  const step = (n: number) => {
    const to = String(Number(year) + n)
    if (to < first.slice(0, 4) || to > last.slice(0, 4)) return null
    return to === now.slice(0, 4) ? '/year' : `/year/${to}`
  }

  const months = Array.from({ length: 12 }, (_, i) => addMonths(`${year}-01`, i))
    .filter((month) => month >= first)
    .map((month) => {
      const { household, charges } = monthContent(data, month)
      const falls = fallsIn(charges, month)
      const { joint } = computeSplit(household, charges)
      return { month, joint, total: totalOf(falls), special: falls.filter(isSpecial) }
    })
  // Les virements ne changent que si les charges changent : un palier par montant
  const steps = months.filter((m, i) => m.joint !== months[i - 1]?.joint)
  const shown = months.find((m) => m.month === now) ?? (year < now ? months.at(-1) : months[0])
  const undated = data.charges.filter((c) => !c.due).length

  return (
    <TabScreen title={t.nav.year} kicker={t.year.kicker} className="year">
      <Stepper
        title={year}
        previous={{ href: step(-1), label: t.year.previous }}
        next={{ href: step(1), label: t.year.next }}
      />
      <section className="stack stack--6">
        <h2 className="lead">{t.year.monthly}</h2>
        <div className="num year__amount">{euros(shown?.joint ?? 0)}</div>
        <p className="caption-13">
          <Amounts>
            {steps.length > 1
              ? t.year.steps(steps.map((s) => t.year.step(euros(s.joint), monthName(s.month))))
              : t.year.steady}
          </Amounts>
        </p>
      </section>
      <section className="stack stack--10">
        <h2 className="lead">{t.year.falls}</h2>
        <ul className="rows">
          {months.map(({ month, total, special }) => (
            <li key={month}>
              <Link
                href={monthHref(month, today)}
                className="row"
                aria-current={month === now ? 'date' : undefined}
              >
                <span className="row__text">
                  <span className="year__month">
                    {monthNameTitle(month)}
                    {month === now && <span className="tag tag--now">{t.month.now}</span>}
                  </span>
                  {special.length > 0 && (
                    <span className="caption-13">
                      <Amounts>
                        {special
                          .map(({ charge }) => `${charge.label} ${euros(charge.amount)}`)
                          .join(', ')}
                      </Amounts>
                    </span>
                  )}
                </span>
                <span className="row__end">
                  <span className="num row__amount">{euros(total)}</span>
                  <ChevronIcon />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="between between--baseline year__total">
          <span>{months.length < 12 ? t.year.totalSince(monthName(first)) : t.year.total}</span>
          <span className="num">{euros(months.reduce((sum, m) => sum + m.total, 0))}</span>
        </div>
        {undated > 0 && (
          <Link href="/dates" className="link-row">
            <span>{t.month.undated(undated)}</span>
            <ArrowRightIcon />
          </Link>
        )}
      </section>
    </TabScreen>
  )
}

const isSpecial = (fall: ReturnType<typeof fallsIn>[number]) => fall.charge.frequency !== 'monthly'
