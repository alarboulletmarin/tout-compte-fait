import { useId, useRef, useState, type FormEvent } from 'react'
import { Redirect, useLocation } from 'wouter'
import { monthsBetween, type Goal } from '../domain/personal'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Amounts } from '../ui/Amounts'
import { Checkbox } from '../ui/Checkbox'
import { TrashIcon } from '../ui/icons'
import { FieldError } from '../ui/Notes'
import { FormHeader } from '../ui/Screens'
import { useToast } from '../ui/Toast'
import { insertAt } from './common'
import { upsert, usePersonal } from './personalCommon'

const GOALS = '/accounts/goals'
// La fin peut aller jusque-là : une liste native reste maniable
const YEARS_AHEAD = 10

export function GoalForm({ id }: { id?: string }) {
  const { personal } = usePersonal()
  const existing = personal.goals.find((g) => g.id === id)
  if (id && !existing) return <Redirect to={GOALS} replace />
  if (!personal.accounts.some((a) => a.kind !== 'current')) return <Redirect to={GOALS} replace />
  return <Form existing={existing} />
}

function Form({ existing }: { existing?: Goal }) {
  const { t, euros, parse } = useI18n()
  const { month: now } = useStore()
  const { personal, change } = usePersonal()
  const [, navigate] = useLocation()
  const toast = useToast()
  const ids = useId()
  const amountRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const text = t.personal.goalForm
  const pots = personal.accounts.filter((a) => a.kind !== 'current')

  const [amountText, setAmountText] = useState(existing ? euros(existing.monthly) : '')
  const [name, setName] = useState(existing?.name ?? '')
  const [from, setFrom] = useState(existing?.from ?? now)
  const [to, setTo] = useState(existing?.to ?? `${now.slice(0, 4)}-12`)
  const [accounts, setAccounts] = useState<readonly string[]>(
    existing?.accounts ?? pots.slice(0, 1).map((a) => a.id),
  )
  const [submitted, setSubmitted] = useState(false)

  const monthly = parse(amountText)
  const valid = monthly !== null && monthly > 0
  const count = monthsBetween(from, to).length
  const amountError = submitted && !valid
  const nameError = submitted && !name.trim()
  const periodError = count === 0
  const accountsError = submitted && accounts.length === 0

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!valid) return amountRef.current?.focus()
    if (!name.trim()) return nameRef.current?.focus()
    if (periodError || accounts.length === 0) return
    const goal: Goal = {
      ...(existing?.actual && { actual: existing.actual }),
      id: existing?.id ?? crypto.randomUUID(),
      name: name.trim(),
      monthly,
      from,
      to,
      accounts: [...accounts],
    }
    change((p) => ({ ...p, goals: upsert(p.goals, goal) }))
    navigate(GOALS, { replace: true })
  }

  function remove(target: Goal) {
    const index = personal.goals.findIndex((g) => g.id === target.id)
    change((p) => ({ ...p, goals: p.goals.filter((g) => g.id !== target.id) }))
    navigate(GOALS, { replace: true })
    toast({
      message: text.deleted(target.name),
      action: {
        label: t.undo,
        run: () => change((p) => ({ ...p, goals: insertAt(p.goals, index, target) })),
      },
    })
  }

  return (
    <form className="screen charge-form" onSubmit={submit} noValidate>
      <FormHeader title={existing ? text.editTitle : text.newTitle} close={GOALS} />
      <main className="charge-form__body">
        <div className={`charge-form__fields${submitted ? ' charge-form__fields--checked' : ''}`}>
          <div className="field">
            <label htmlFor={`${ids}-amount`} className="field__label">
              {text.monthly}
            </label>
            <input
              id={`${ids}-amount`}
              ref={amountRef}
              className="num input-amount"
              inputMode="decimal"
              enterKeyHint="next"
              autoComplete="off"
              placeholder={t.form.amountPlaceholder}
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
              onBlur={() => monthly !== null && setAmountText(euros(monthly))}
              aria-invalid={amountError}
              aria-describedby={amountError ? `${ids}-amount-error` : undefined}
            />
            {amountError && <FieldError id={`${ids}-amount-error`}>{t.errors.amount}</FieldError>}
          </div>
          <div className="field">
            <label htmlFor={`${ids}-name`} className="field__label">
              {text.name}
            </label>
            <input
              id={`${ids}-name`}
              ref={nameRef}
              className="input"
              autoComplete="off"
              autoCapitalize="sentences"
              enterKeyHint="done"
              placeholder={text.placeholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={nameError}
              aria-describedby={nameError ? `${ids}-name-error` : undefined}
            />
            {nameError && <FieldError id={`${ids}-name-error`}>{text.errorName}</FieldError>}
          </div>
          <div className="stack stack--8">
            <div className="accounts__ends">
              <MonthSelect id={`${ids}-from`} label={text.from} value={from} onChange={setFrom} />
              <MonthSelect id={`${ids}-to`} label={text.to} value={to} onChange={setTo} />
            </div>
            {periodError ? (
              <FieldError id={`${ids}-period-error`}>{text.errorPeriod}</FieldError>
            ) : (
              valid && (
                <p className="caption-13">
                  <Amounts>{text.total(euros(monthly * count), count)}</Amounts>
                </p>
              )
            )}
          </div>
          <fieldset className="fieldset">
            <legend className="field__label legend">{text.accounts}</legend>
            {pots.map((a) => (
              <Checkbox
                key={a.id}
                checked={accounts.includes(a.id)}
                onChange={(on) =>
                  setAccounts((all) => (on ? [...all, a.id] : all.filter((x) => x !== a.id)))
                }
                hint={t.personal.accounts.kinds[a.kind]}
              >
                {a.name}
              </Checkbox>
            ))}
            {accountsError && (
              <FieldError id={`${ids}-accounts-error`}>{text.errorAccounts}</FieldError>
            )}
          </fieldset>
        </div>
        <div className={`charge-form__foot${existing ? ' charge-form__foot--edit' : ''}`}>
          <button type="submit" className="button button--primary">
            {existing ? text.save : text.add}
          </button>
          {existing && (
            <button
              type="button"
              className="button-link button-link--danger"
              onClick={() => remove(existing)}
            >
              <TrashIcon />
              {text.delete}
            </button>
          )}
        </div>
      </main>
    </form>
  )
}

/** Liste native : `<input type="month">` manque à Firefox et à Safari sur ordinateur. */
function MonthSelect(props: {
  id: string
  label: string
  value: string
  onChange: (month: string) => void
}) {
  const { monthTitle } = useI18n()
  const { month: now } = useStore()
  const year = Number(now.slice(0, 4))
  const first = [props.value, `${year - 1}-01`].sort()[0] ?? now
  const last = [props.value, `${year + YEARS_AHEAD}-12`].sort().at(-1) ?? now
  return (
    <div className="field">
      <label htmlFor={props.id} className="field__label">
        {props.label}
      </label>
      <select
        id={props.id}
        className="input select"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      >
        {monthsBetween(first, last).map((m) => (
          <option key={m} value={m}>
            {monthTitle(m)}
          </option>
        ))}
      </select>
    </div>
  )
}
