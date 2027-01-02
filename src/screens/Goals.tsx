import { useId, useState, type FormEvent } from 'react'
import { Link } from 'wouter'
import { goalProgress, type Goal, type GoalProgress } from '../domain/personal'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Amounts } from '../ui/Amounts'
import { PencilIcon, PlusIcon } from '../ui/icons'
import { FieldError } from '../ui/Notes'
import { Sheet } from '../ui/Sheet'
import { upsert, usePersonal } from './personalCommon'
import { PersonalScreen } from './PersonalScreen'

/** Ce qu'on veut mettre de côté, et où l'on en est. */
export function Goals() {
  const { t } = useI18n()
  const { personal } = usePersonal()
  const text = t.personal.goals
  const possible = personal.accounts.some((a) => a.kind !== 'current')
  return (
    <PersonalScreen title={t.personal.tabs.goals}>
      {personal.goals.map((g) => (
        <GoalCard key={g.id} goal={g} />
      ))}
      {possible ? (
        <>
          {personal.goals.length === 0 && <p className="sheet__text">{text.empty}</p>}
          <Link href="/accounts/goals/new" className="button-dashed">
            <PlusIcon />
            {text.add}
          </Link>
        </>
      ) : (
        <>
          <p className="sheet__text">{text.needAccount}</p>
          <Link href="/accounts/list/new" className="button-dashed">
            <PlusIcon />
            {t.personal.accounts.add}
          </Link>
        </>
      )}
    </PersonalScreen>
  )
}

function GoalCard({ goal }: { goal: Goal }) {
  const { t, euros, month: monthLabel, monthName } = useI18n()
  const { month: now } = useStore()
  const { personal } = usePersonal()
  const [fixing, setFixing] = useState(false)
  const text = t.personal.goals
  const progress = goalProgress(personal, goal, now)
  const names = personal.accounts.filter((a) => goal.accounts.includes(a.id)).map((a) => a.name)
  const started = goal.from <= now

  return (
    <section className="card card--large stack stack--14" aria-labelledby={`goal-${goal.id}`}>
      <div className="between goal__head">
        <h2 id={`goal-${goal.id}`} className="goal__title">
          {goal.name}
        </h2>
        <Link
          href={`/accounts/goals/${goal.id}`}
          className="icon-button goal__edit"
          aria-label={text.edit(goal.name)}
        >
          <PencilIcon />
        </Link>
      </div>
      <div className="stack stack--6">
        <div className="num amount-xl">{euros(progress.saved)}</div>
        <p className="caption-13">
          <Amounts>
            {text.of(euros(progress.target), euros(goal.monthly), progress.months.length)}
          </Amounts>
        </p>
      </div>
      <ol className="goal__months">
        {progress.months.map(({ month, saved }) => {
          const state =
            saved !== null && saved >= goal.monthly
              ? 'full'
              : saved !== null && saved > 0
                ? 'part'
                : month < now || saved === 0
                  ? 'missed'
                  : 'open'
          const what =
            saved !== null && saved > 0
              ? euros(saved)
              : state === 'missed'
                ? text.nothing
                : text.upcoming
          return (
            <li key={month} className={`goal__month${month === now ? ' goal__month--now' : ''}`}>
              <span className={`goal__cell goal__cell--${state}`} aria-hidden="true" />
              <span aria-hidden="true">{monthName(month).charAt(0).toUpperCase()}</span>
              <span className="visually-hidden">{text.cell(monthLabel(month), what)}</span>
            </li>
          )
        })}
      </ol>
      <p className="goal__verdict">
        <Amounts>{verdict(goal, progress)}</Amounts>
      </p>
      <p className="caption-13">
        {names.length > 0 ? `${text.accounts(names)} ${text.how}` : text.noAccount}
      </p>
      {started && (
        <button type="button" className="button-small goal__fix" onClick={() => setFixing(true)}>
          {text.fix}
        </button>
      )}
      {fixing && (
        <FixSheet goal={goal} progress={progress} now={now} onClose={() => setFixing(false)} />
      )}
    </section>
  )

  function verdict({ to }: Goal, p: GoalProgress): string {
    if (p.saved >= p.target) return text.reached
    if (p.open === 0) return text.over(euros(p.target - p.saved))
    const planned = euros(p.planned)
    return p.projected >= p.target
      ? text.onTrack(planned, euros(p.projected), monthLabel(to))
      : text.behind(planned, euros(p.target - p.projected), euros(p.pace), monthLabel(to))
  }
}

/** Un oubli, un virement d'un autre montant, une somme versée à la main : on note le vrai chiffre. */
function FixSheet(props: { goal: Goal; progress: GoalProgress; now: string; onClose: () => void }) {
  const { t, euros, parse, monthTitle } = useI18n()
  const { change } = usePersonal()
  const ids = useId()
  const { goal } = props
  const text = t.personal.goals
  const past = props.progress.months.filter((m) => m.month <= props.now).reverse()
  const shown = (month: string) => {
    const saved = past.find((m) => m.month === month)?.saved ?? null
    return saved === null ? '' : euros(saved)
  }
  const [month, setMonth] = useState(past[0]?.month ?? props.now)
  const [value, setValue] = useState(() => shown(month))
  const [submitted, setSubmitted] = useState(false)
  const amount = value.trim() === '' ? null : parse(value)
  const invalid = value.trim() !== '' && amount === null

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (invalid) return
    const actual = Object.fromEntries(
      Object.entries(goal.actual ?? {}).filter(([m]) => m !== month),
    )
    if (amount !== null) actual[month] = amount
    change((p) => ({ ...p, goals: upsert(p.goals, { ...goal, actual }) }))
    props.onClose()
  }

  return (
    <Sheet open onClose={props.onClose} labelledBy={`${ids}-title`}>
      <h2 id={`${ids}-title`} className="sheet__title">
        {text.fixTitle}
      </h2>
      <form className="stack stack--16" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor={`${ids}-month`} className="field__label">
            {text.fixMonth}
          </label>
          <select
            id={`${ids}-month`}
            className="input select"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value)
              setValue(shown(e.target.value))
            }}
          >
            {past.map((m) => (
              <option key={m.month} value={m.month}>
                {monthTitle(m.month)}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${ids}-amount`} className="field__label">
            {text.fixAmount}
          </label>
          <input
            id={`${ids}-amount`}
            className="input num"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            placeholder={t.form.amountPlaceholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={submitted && invalid}
            aria-describedby={`${ids}-hint`}
          />
          {submitted && invalid ? (
            <FieldError id={`${ids}-hint`}>{t.errors.income}</FieldError>
          ) : (
            <p id={`${ids}-hint`} className="caption-13">
              {text.fixHint}
            </p>
          )}
        </div>
        <div className="stack stack--8">
          <button type="submit" className="button button--primary">
            {text.fixSave}
          </button>
          <button type="button" className="button-plain" onClick={props.onClose}>
            {text.cancel}
          </button>
        </div>
      </form>
    </Sheet>
  )
}
