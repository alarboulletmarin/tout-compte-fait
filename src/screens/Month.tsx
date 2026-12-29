import { useState } from 'react'
import { Link, Redirect } from 'wouter'
import { at } from '../domain/at'
import { addMonths, deadline, fallsIn, monthOfDay } from '../domain/schedule'
import { creditors, debtors, transferOf, type Split } from '../domain/split'
import { useI18n } from '../i18n/i18n'
import { MonthView, useStore } from '../storage/store'
import { ArrowRightIcon, PlusIcon, ShareIcon } from '../ui/icons'
import { InfoNote } from '../ui/Notes'
import { TabScreen } from '../ui/Screens'
import { Shape } from '../ui/Shape'
import { Stepper } from '../ui/Stepper'
import { useMediaQuery, WIDE } from '../ui/useMediaQuery'
import { useNames } from './common'
import { useChanges } from './Comparison'
import { CreditorNote } from './CreditorNote'
import { Dashboard } from './Dashboard'
import { EqualFallbackNote } from './EqualFallbackNote'
import { Falls } from './Falls'
import { MarkDone } from './MarkDone'
import { monthHref, monthRange, readMonth } from './months'
import { RecapSheet } from './RecapSheet'

/** Un mois : ce que chacun vire, puis ce qui tombe et quand. Sans `month`, le mois courant. */
export function Month(props: { month?: string }) {
  const { t, dayTitle, monthTitle } = useI18n()
  const { data, today } = useStore()
  const wide = useMediaQuery(WIDE)
  const month = readMonth(data, today, props.month)
  if (month === null) return <Redirect to="/" replace />

  const now = monthOfDay(today)
  if (month === now && data.charges.length === 0) {
    return (
      <TabScreen title={t.nav.month} kicker={dayTitle(today)} className="empty-state">
        <Empty />
      </TabScreen>
    )
  }

  const { first, last } = monthRange(data, today)
  const carried = Object.hasOwn(data.history, month) && data.history[month]?.carried
  const step = (n: number) => {
    const to = addMonths(month, n)
    return to < first || to > last ? null : monthHref(to, today)
  }

  return (
    <TabScreen
      title={t.nav.month}
      kicker={
        month === now ? (
          dayTitle(today)
        ) : (
          <Link href="/" className="topbar__link">
            {t.month.backToNow}
          </Link>
        )
      }
      className={wide ? 'dashboard-screen' : 'transfers'}
    >
      <Stepper
        title={monthTitle(month)}
        status={month === now ? t.month.now : month < now ? t.month.kept : t.month.planned}
        previous={{ href: step(-1), label: t.month.previous }}
        next={{ href: step(1), label: t.month.next }}
      />
      <MonthView month={month}>
        {carried && month < now && <CarriedNote month={month} />}
        {wide ? <Dashboard /> : <Body />}
      </MonthView>
    </TabScreen>
  )
}

function CarriedNote({ month }: { month: string }) {
  const { t, month: monthLabel } = useI18n()
  return <InfoNote>{t.month.carriedNote(monthLabel(month))}</InfoNote>
}

function Body() {
  const { t } = useI18n()
  const { month, today } = useStore()
  const changes = useChanges()
  const [recap, setRecap] = useState(false)
  const home = monthHref(month, today)

  return (
    <>
      <TransferBody />
      <Falls />
      <div className="stack stack--10">
        <button
          type="button"
          className="button button--primary button--icon"
          onClick={() => setRecap(true)}
        >
          <ShareIcon />
          {t.recap.open}
        </button>
        <Link href={home === '/' ? '/detail' : `${home}/detail`} className="link-row">
          <span className="stack">
            {t.transfers.seeDetail}
            {changes && <span className="caption">{changes}</span>}
          </span>
          <ArrowRightIcon />
        </Link>
      </div>
      <RecapSheet open={recap} onClose={() => setRecap(false)} />
    </>
  )
}

/** « À virer sur le joint avant le 5 janvier », selon le mois affiché et ce qui est déjà viré. */
// eslint-disable-next-line react-refresh/only-export-components
export function useTransferTitle(): string {
  const { t, day, monthName } = useI18n()
  const { data, charges, split, month, today } = useStore()
  const now = monthOfDay(today)
  if (month < now) return t.month.past(monthName(month))

  const done = data.history[month]?.done ?? {}
  const payers = data.household.members.filter((_, i) => transferOf(split, i) > 0)
  if (month === now && payers.length > 0 && payers.every((m) => done[m.id])) {
    return t.month.allDone(monthName(month))
  }
  const due = deadline(fallsIn(charges, month))
  const before = due && day(due)
  return split.reimbursements.length > 0
    ? t.month.toTransferNegative(before)
    : t.month.toTransfer(before)
}

/** Les virements du mois affiché, avec la note de répartition égale. */
function TransferBody() {
  const { split } = useStore()
  const title = useTransferTitle()
  return (
    <>
      <section className="stack stack--16">
        <h2 className="lead">{title}</h2>
        {split.reimbursements.length > 0 ? <Reimbursement split={split} /> : <Regular />}
      </section>
      <EqualFallbackNote />
    </>
  )
}

function Regular() {
  const { euros } = useI18n()
  const { split } = useStore()
  const names = useNames()
  return names.map((name, i) => (
    <div key={i} className="stack stack--8">
      <div className="transfer">
        <div className="transfer__who">
          <Shape of={i} />
          {name}
        </div>
        <div className="num transfer__amount">{euros(at(split.toJoint, i))}</div>
      </div>
      <MarkDone index={i} />
    </div>
  ))
}

/** Des membres paient déjà plus que leur part : ils ne virent rien, les autres les remboursent. */
function Reimbursement({ split }: { split: Split }) {
  const { t, euros } = useI18n()
  const names = useNames()

  return (
    <>
      {creditors(split).map((to) => (
        <div key={to} className="stack stack--6">
          <div className="transfer">
            <div className="transfer__who">
              <Shape of={to} />
              {names[to]}
            </div>
            <div className="transfer__nothing">{t.transfers.nothing}</div>
          </div>
          <p className="transfer__why">{t.transfers.alreadyMore(at(names, to))}</p>
        </div>
      ))}

      {debtors(split).map((from) => {
        const payments = split.reimbursements.filter((r) => r.from === from)
        const onJoint = at(split.toJoint, from)
        const who = (
          <div className="transfer__who">
            <Shape of={from} />
            {names[from]}
          </div>
        )
        if (transferOf(split, from) === 0) {
          return (
            <div key={from} className="transfer">
              {who}
              <div className="transfer__nothing">{t.transfers.nothing}</div>
            </div>
          )
        }
        return (
          <div key={from} className="stack stack--12">
            {who}
            {onJoint > 0 && (
              <div className="transfer transfer--sub">
                <span className="transfer__to">
                  <Shape of="joint" />
                  {t.transfers.onJoint}
                </span>
                <span className="num transfer__amount--sub">{euros(onJoint)}</span>
              </div>
            )}
            {payments.map((r) => (
              <div key={r.to} className="transfer transfer--sub">
                <span className="transfer__to">
                  <Shape of={r.to} />
                  {t.transfers.directly(at(names, r.to))}
                </span>
                <span className="num transfer__amount--sub">{euros(r.amount)}</span>
              </div>
            ))}
            <MarkDone index={from} />
          </div>
        )
      })}

      {creditors(split).map((to) => (
        <CreditorNote key={to} index={to} />
      ))}
    </>
  )
}

function Empty() {
  const { t, share } = useI18n()
  const { split } = useStore()
  const names = useNames()

  return (
    <>
      <div className="ghosts" aria-hidden="true">
        <span className="ghost ghost--member1" />
        <span className="ghost ghost--joint" />
        <span className="ghost ghost--member2" />
      </div>
      <div className="stack stack--10 empty-state__text">
        <h1 className="empty-state__title">{t.transfers.emptyTitle}</h1>
        <p>{t.transfers.emptyText}</p>
      </div>
      <Link href="/charges/new" className="button button--primary button--inline">
        <PlusIcon />
        {t.transfers.emptyAdd}
      </Link>
      <div className="share-legend">
        {names.map((name, i) => (
          <span key={i} className="share-legend__item">
            <Shape of={i} />
            {name} {share(at(split.shares, i))}
          </span>
        ))}
      </div>
      <EqualFallbackNote />
    </>
  )
}
