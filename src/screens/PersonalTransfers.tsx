import type { ReactNode } from 'react'
import { Link } from 'wouter'
import { at } from '../domain/at'
import { markDone } from '../domain/history'
import { markTransfer, transferKey } from '../domain/personal'
import { dayIn } from '../domain/schedule'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Amounts } from '../ui/Amounts'
import { ArrowRightIcon, WarningIcon } from '../ui/icons'
import { InfoNote } from '../ui/Notes'
import { Shape } from '../ui/Shape'
import { useNames } from './common'
import { MarkButton } from './MarkDone'
import { usePersonal } from './personalCommon'
import { KindIcon, PersonalScreen } from './PersonalScreen'

/** Ce qu'il faut virer ce mois-ci d'un compte à l'autre, puis ce qui reste. */
export function PersonalTransfers() {
  const { t, euros } = useI18n()
  const { plan, main } = usePersonal()
  const text = t.personal.transfers
  const left = plan.left[main.id] ?? 0

  return (
    <PersonalScreen title={t.personal.tabs.transfers} className="accounts--wide">
      {plan.incomeMissing && (
        <div className="stack stack--8">
          <InfoNote strong>{text.incomeMissing}</InfoNote>
          <Link href="/household" className="link-row">
            {text.fillIncome}
            <ArrowRightIcon />
          </Link>
        </div>
      )}
      {left < 0 && !plan.incomeMissing && (
        <div className="sheet__error" role="alert">
          <WarningIcon />
          <p>
            <Amounts>{text.missing(euros(-left), main.name)}</Amounts>
          </p>
        </div>
      )}
      {plan.received > 0 && (
        <InfoNote>
          <Amounts>{text.received(euros(plan.received))}</Amounts>
        </InfoNote>
      )}
      <div className="accounts__columns">
        <Transfers />
        <Left />
      </div>
    </PersonalScreen>
  )
}

function Transfers() {
  const { t, euros, day } = useI18n()
  const { data, month, update } = useStore()
  const { personal, plan, account, change, main } = usePersonal()
  const names = useNames()
  const text = t.personal.transfers
  const before = (n: number | null) => (n === null ? [] : [text.before(day(dayIn(month, n)))])

  const { household } = plan
  // Le compte principal d'abord : les autres virent ce qu'ils viennent de recevoir
  const sources = [
    ...new Set([
      ...(household.amount > 0 ? [main.id] : []),
      ...plan.transfers
        .map((x) => x.from)
        .sort((a, b) => Number(b === main.id) - Number(a === main.id)),
    ]),
  ]
  if (sources.length === 0) return <p className="caption-13">{text.none}</p>

  return (
    <div className="stack accounts__sources">
      {sources.map((source) => (
        <section key={source} className="stack" aria-labelledby={`from-${source}`}>
          <h2 id={`from-${source}`} className="lead accounts__from">
            {source === main.id ? text.from(account(source).name) : text.then(account(source).name)}
          </h2>
          {source === main.id && household.amount > 0 && (
            <Item
              icon={<Shape of="joint" />}
              name={text.joint}
              amount={household.amount}
              why={[
                ...before(household.day),
                text.share(euros(plan.due), plan.paid > 0 ? euros(plan.paid) : null),
                ...(household.direct.length > 0
                  ? [
                      text.direct(
                        household.direct.map((r) =>
                          text.directItem(euros(r.amount), at(names, r.to)),
                        ),
                      ),
                    ]
                  : []),
              ]}
            >
              {/* La même marque que sur l'écran Mois : elle vit dans les données du foyer */}
              <MarkButton
                name={text.joint}
                amount={household.amount}
                done={data.history[month]?.done?.[personal.owner]}
                current
                onChange={(mark) => update((d) => markDone(d, month, personal.owner, mark))}
              />
            </Item>
          )}
          {plan.transfers
            .filter((x) => x.from === source)
            .map((x) => {
              const key = transferKey(x.from, x.to)
              const to = account(x.to)
              return (
                <Item
                  key={key}
                  icon={<KindIcon kind={to.kind} />}
                  name={to.name}
                  amount={x.amount}
                  why={[...before(x.day), text.covers(x.labels)]}
                >
                  <MarkButton
                    name={to.name}
                    amount={x.amount}
                    done={personal.done[month]?.[key]}
                    current
                    onChange={(mark) => change((p) => markTransfer(p, month, key, mark))}
                  />
                </Item>
              )
            })}
        </section>
      ))}
    </div>
  )
}

function Item(props: {
  icon: ReactNode
  name: string
  amount: number
  why: readonly string[]
  children: ReactNode
}) {
  const { euros } = useI18n()
  return (
    <div className="stack stack--8 accounts__transfer">
      <div className="transfer">
        <div className="transfer__who">
          {props.icon}
          {props.name}
        </div>
        <div className="num accounts__amount">{euros(props.amount)}</div>
      </div>
      <p className="caption-13 accounts__why">
        <Amounts>{props.why.join(' ')}</Amounts>
      </p>
      {props.children}
    </div>
  )
}

/** Le reste du mois, et où part le revenu : une trame par poste, jamais la couleur seule. */
function Left() {
  const { t, euros, share } = useI18n()
  const { plan, main } = usePersonal()
  const text = t.personal.transfers
  const left = plan.left[main.id] ?? 0
  const parts = [
    { key: 'household', amount: plan.due },
    { key: 'spending', amount: plan.spending },
    { key: 'savings', amount: plan.savings },
    { key: 'investments', amount: plan.investments },
    { key: 'rest', amount: Math.max(0, plan.rest) },
  ] as const

  return (
    <section className="stack stack--14" aria-labelledby="left-title">
      <div className="stack stack--6">
        <h2 id="left-title" className="lead">
          {text.left(main.name)}
        </h2>
        <div className={`num amount-xl${left < 0 ? ' amount-xl--short' : ''}`}>{euros(left)}</div>
        <p className="caption-13">
          <Amounts>{text.leftHint(euros(plan.income))}</Amounts>
        </p>
      </div>
      <div className="split-bar" aria-hidden="true">
        {parts.map(
          (p) =>
            p.amount > 0 && (
              <span
                key={p.key}
                className={`split-bar__part use use--${p.key}`}
                style={{ flexGrow: p.amount }}
              />
            ),
        )}
      </div>
      <ul className="rows">
        {parts.map((p) => (
          <li key={p.key} className="use-row">
            <span className={`use-row__swatch use use--${p.key}`} aria-hidden="true" />
            <span className="use-row__label">{text.parts[p.key]}</span>
            <span className="num">{euros(p.amount)}</span>
            {plan.income > 0 && (
              <span className="use-row__share">{share(p.amount / plan.income)}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
