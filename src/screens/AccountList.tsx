import type { ReactNode } from 'react'
import { Link } from 'wouter'
import {
  monthlyMove,
  ownCharges,
  routeOf,
  type Move,
  type PersonalAccount,
} from '../domain/personal'
import { dayNumber } from '../domain/schedule'
import { monthlyAmount } from '../domain/split'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { ChevronIcon, PlusIcon } from '../ui/icons'
import { usePersonal } from './personalCommon'
import { KindIcon, PersonalScreen } from './PersonalScreen'

/** Chaque compte avec ce qui y entre et ce qui en sort, par mois. */
export function AccountList() {
  const { t } = useI18n()
  const { personal } = usePersonal()
  return (
    <PersonalScreen title={t.personal.tabs.accounts} className="accounts--list">
      {personal.accounts.map((a) => (
        <AccountSection key={a.id} account={a} />
      ))}
      <Link href="/accounts/list/new" className="button-dashed">
        <PlusIcon />
        {t.personal.accounts.add}
      </Link>
      <Link href="/accounts/moves/new" className="fab">
        <PlusIcon />
        {t.personal.accounts.addMove}
      </Link>
    </PersonalScreen>
  )
}

function AccountSection({ account: a }: { account: PersonalAccount }) {
  const { t, euros } = useI18n()
  const { data, charges } = useStore()
  const { personal, plan, account } = usePersonal()
  const text = t.personal.accounts
  const salary = data.household.members.find((m) => m.id === personal.owner)?.income ?? 0
  const isMain = a.id === personal.main
  const into = personal.moves.filter((m) => m.to === a.id)
  const out = personal.moves.filter((m) => m.from === a.id)
  const paid = ownCharges(personal, charges).filter((c) => routeOf(personal, c.id) === a.id)
  const auto = plan.transfers.filter((x) => x.auto > 0 && (isMain || x.to === a.id))

  const when = (day: number | undefined) => (day ? `, ${t.charges.everyMonthOn(day)}` : '')
  const often = (m: Move) =>
    m.frequency === 'monthly'
      ? when(m.day)
      : `, ${t.charges.notDated(euros(m.amount), t.charges.every[m.frequency])}`

  const rows: ReactNode[] = [
    isMain && salary > 0 && (
      <Row
        key="income"
        label={text.income}
        sub={text.incomeFrom}
        amount={salary}
        href="/household"
      />
    ),
    isMain && plan.received > 0 && (
      <Row key="received" label={text.received} sub={text.toJointHint} amount={plan.received} />
    ),
    ...into.map((m) => (
      <Row
        key={m.id}
        label={m.label}
        sub={(m.from === null ? text.otherIncome : text.from(account(m.from).name)) + often(m)}
        amount={monthlyMove(m)}
        href={`/accounts/moves/${m.id}`}
      />
    )),
    ...(isMain
      ? []
      : auto.map((x) => (
          <Row
            key="auto"
            label={text.computed}
            sub={text.from(account(x.from).name)}
            amount={x.auto}
          />
        ))),
    isMain && plan.household.amount > 0 && (
      <Row
        key="household"
        label={text.toJoint}
        sub={text.toJointHint}
        amount={-plan.household.amount}
      />
    ),
    ...paid.map((c) => (
      <Row
        key={c.id}
        label={c.label}
        sub={
          text.householdCharge +
          (c.frequency !== 'monthly'
            ? `, ${t.charges.notDated(euros(c.amount), t.charges.every[c.frequency])}`
            : when(c.due ? dayNumber(c.due) : undefined))
        }
        amount={-monthlyAmount(c)}
        href={`/charges/${c.id}`}
      />
    )),
    ...out.map((m) => (
      <Row
        key={m.id}
        label={m.label}
        sub={(m.to === null ? text.spending : text.to(account(m.to).name)) + often(m)}
        amount={-monthlyMove(m)}
        href={`/accounts/moves/${m.id}`}
      />
    )),
    ...(isMain
      ? auto.map((x) => (
          <Row
            key={`auto-${x.to}`}
            label={text.computed}
            sub={text.to(account(x.to).name)}
            amount={-x.auto}
          />
        ))
      : []),
  ].filter(Boolean)

  const current = a.kind === 'current'
  const total = current ? (plan.left[a.id] ?? 0) : into.reduce((sum, m) => sum + monthlyMove(m), 0)

  return (
    <section aria-labelledby={`wallet-${a.id}`}>
      <Link href={`/accounts/list/${a.id}`} className="row wallet" aria-label={text.edit(a.name)}>
        <span className="wallet__name">
          <KindIcon kind={a.kind} />
          <span className="row__text">
            <h2 id={`wallet-${a.id}`} className="wallet__title">
              {a.name}
            </h2>
            <span className="row__sub">{isMain ? text.main : text.kinds[a.kind]}</span>
          </span>
        </span>
        <span className="row__end">
          <span className="row__amounts">
            <span className={`num row__amount${total < 0 ? ' row__amount--short' : ''}`}>
              {euros(total)}
            </span>
            <span className="row__per">{current ? text.left : text.gets}</span>
          </span>
          <ChevronIcon />
        </span>
      </Link>
      {rows.length > 0 ? (
        <ul className="rows">{rows}</ul>
      ) : (
        <p className="caption-13 wallet__empty">{text.empty}</p>
      )}
    </section>
  )
}

/** Une ligne ; sans lien, elle est calculée et ne se modifie pas ici. */
function Row(props: { label: string; sub: string; amount: number; href?: string }) {
  const { euros } = useI18n()
  const sign = props.amount < 0 ? '−' : '+'
  const content = (
    <>
      <span className="row__text">
        <span className="row__title">{props.label}</span>
        <span className="row__sub">{props.sub}</span>
      </span>
      <span className="row__end">
        <span className="num row__amount">
          {sign}
          {euros(Math.abs(props.amount))}
        </span>
        {props.href ? <ChevronIcon /> : <span className="row__gap" />}
      </span>
    </>
  )
  return (
    <li>
      {props.href ? (
        <Link href={props.href} className="row">
          {content}
        </Link>
      ) : (
        <div className="row">{content}</div>
      )}
    </li>
  )
}
