import { useId, useRef, useState, type FormEvent } from 'react'
import { Redirect, useLocation } from 'wouter'
import type { Move } from '../domain/personal'
import { MONTHS } from '../domain/split'
import type { Frequency } from '../domain/types'
import { useI18n } from '../i18n/i18n'
import { TrashIcon } from '../ui/icons'
import { FieldError } from '../ui/Notes'
import { FormHeader } from '../ui/Screens'
import { useToast } from '../ui/Toast'
import { insertAt } from './common'
import { upsert, usePersonal } from './personalCommon'

type Direction = 'in' | 'out' | 'between'
const DIRECTIONS: Direction[] = ['in', 'out', 'between']
const FREQUENCIES: Frequency[] = ['monthly', 'quarterly', 'yearly']
const LIST = '/accounts/list'

const directionOf = (move: Move): Direction =>
  move.from === null ? 'in' : move.to === null ? 'out' : 'between'

export function MoveForm({ id }: { id?: string }) {
  const existing = usePersonal().personal.moves.find((m) => m.id === id)
  if (id && !existing) return <Redirect to={LIST} replace />
  return <Form existing={existing} />
}

function Form({ existing }: { existing?: Move }) {
  const { t, euros, parse } = useI18n()
  const { personal, plan, planWith, account, change, main } = usePersonal()
  const [, navigate] = useLocation()
  const toast = useToast()
  const ids = useId()
  const amountRef = useRef<HTMLInputElement>(null)
  const labelRef = useRef<HTMLInputElement>(null)
  const text = t.personal.moveForm
  const wallets = personal.accounts.filter((a) => a.kind === 'current')

  const [direction, setDirection] = useState<Direction>(existing ? directionOf(existing) : 'out')
  const [amountText, setAmountText] = useState(existing ? euros(existing.amount) : '')
  const [label, setLabel] = useState(existing?.label ?? '')
  const [from, setFrom] = useState(existing?.from ?? main.id)
  const [picked, setPicked] = useState(existing?.to ?? '')
  const [frequency, setFrequency] = useState<Frequency>(existing?.frequency ?? 'monthly')
  const [day, setDay] = useState(existing?.day)
  const [submitted, setSubmitted] = useState(false)

  // L'arrivée possible dépend du sens et du départ : un choix devenu impossible cède la place
  const targets = direction === 'in' ? wallets : personal.accounts.filter((a) => a.id !== from)
  const to = targets.find((a) => a.id === picked) ?? targets[0]

  const amount = parse(amountText)
  const valid = amount !== null && amount > 0
  const amountError = submitted && !valid
  const labelError = submitted && !label.trim()
  const possible = direction === 'out' || to !== undefined

  const [newId] = useState(() => crypto.randomUUID())
  const move: Move = {
    id: existing?.id ?? newId,
    label: label.trim(),
    amount: amount ?? 0,
    frequency,
    from: direction === 'in' ? null : from,
    to: direction === 'out' ? null : (to?.id ?? null),
    ...(frequency === 'monthly' && day && { day }),
  }
  const after =
    valid && possible
      ? (planWith({ ...personal, moves: upsert(personal.moves, move) }).left[main.id] ?? 0)
      : null
  const before = plan.left[main.id] ?? 0

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!valid) return amountRef.current?.focus()
    if (!label.trim()) return labelRef.current?.focus()
    if (!possible) return
    change((p) => ({ ...p, moves: upsert(p.moves, move) }))
    navigate(LIST, { replace: true })
  }

  function remove(target: Move) {
    const index = personal.moves.findIndex((m) => m.id === target.id)
    change((p) => ({ ...p, moves: p.moves.filter((m) => m.id !== target.id) }))
    navigate(LIST, { replace: true })
    toast({
      message: text.deleted(target.label),
      action: {
        label: t.undo,
        run: () => change((p) => ({ ...p, moves: insertAt(p.moves, index, target) })),
      },
    })
  }

  return (
    <form className="screen charge-form" onSubmit={submit} noValidate>
      <FormHeader title={existing ? text.editTitle : text.newTitle} close={LIST} />
      <main className="charge-form__body">
        <div className={`charge-form__fields${submitted ? ' charge-form__fields--checked' : ''}`}>
          <fieldset className="fieldset">
            <legend className="field__label legend">{text.direction}</legend>
            <div className="segmented">
              {DIRECTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className="segment"
                  aria-pressed={direction === d}
                  onClick={() => setDirection(d)}
                >
                  {text.directions[d]}
                </button>
              ))}
            </div>
            <p className="caption-13" role="status">
              {direction !== 'between'
                ? text.hints[direction]
                : to
                  ? text.hints[to.kind]
                  : text.oneAccount}
            </p>
          </fieldset>

          <div className="field">
            <label htmlFor={`${ids}-amount`} className="field__label">
              {t.form.amount}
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
              onBlur={() => amount !== null && setAmountText(euros(amount))}
              aria-invalid={amountError}
              aria-describedby={amountError ? `${ids}-amount-error` : undefined}
            />
            {amountError && <FieldError id={`${ids}-amount-error`}>{t.errors.amount}</FieldError>}
          </div>

          <div className="field">
            <label htmlFor={`${ids}-label`} className="field__label">
              {t.form.label}
            </label>
            <input
              id={`${ids}-label`}
              ref={labelRef}
              className="input"
              autoComplete="off"
              autoCapitalize="sentences"
              enterKeyHint="done"
              placeholder={text.placeholder}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              aria-invalid={labelError}
              aria-describedby={labelError ? `${ids}-label-error` : undefined}
            />
            {labelError && <FieldError id={`${ids}-label-error`}>{text.error}</FieldError>}
          </div>

          <div className="accounts__ends">
            {direction !== 'in' && (
              <div className="field">
                <label htmlFor={`${ids}-from`} className="field__label">
                  {text.from}
                </label>
                <select
                  id={`${ids}-from`}
                  className="input select"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                >
                  {wallets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {direction !== 'out' && to && (
              <div className="field">
                <label htmlFor={`${ids}-to`} className="field__label">
                  {text.to}
                </label>
                <select
                  id={`${ids}-to`}
                  className="input select"
                  value={to.id}
                  onChange={(e) => setPicked(e.target.value)}
                >
                  {targets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <fieldset className="fieldset">
            <legend className="field__label legend">{t.form.frequency}</legend>
            <div className="segmented">
              {FREQUENCIES.map((f) => (
                <button
                  key={f}
                  type="button"
                  className="segment"
                  aria-pressed={frequency === f}
                  onClick={() => setFrequency(f)}
                >
                  {t.form.frequencies[f]}
                </button>
              ))}
            </div>
          </fieldset>

          {frequency === 'monthly' && (
            <div className="field">
              <label htmlFor={`${ids}-day`} className="field__label">
                {text.day}
              </label>
              <select
                id={`${ids}-day`}
                className="input select"
                value={day ?? ''}
                onChange={(e) => setDay(Number(e.target.value) || undefined)}
              >
                <option value="">{text.noDay}</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className={`charge-form__foot${existing ? ' charge-form__foot--edit' : ''}`}>
          {frequency !== 'monthly' && (
            <div className="between caption-13">
              <span>{t.form.monthlyEquivalent}</span>
              <span className="num charge-form__monthly">
                {valid ? euros(Math.round(amount / MONTHS[frequency])) : '–'}
              </span>
            </div>
          )}
          <div className="between caption-13">
            <span>{text.left(account(main.id).name)}</span>
            <span className="num impact__values charge-form__monthly">
              {after !== null && after !== before ? (
                <>
                  <del className="impact__old">{euros(before)}</del>
                  <span className="impact__arrow" aria-hidden="true">
                    →
                  </span>
                  <ins className="impact__new">{euros(after)}</ins>
                </>
              ) : (
                euros(before)
              )}
            </span>
          </div>
          <button type="submit" className="button button--primary" disabled={!possible}>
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
