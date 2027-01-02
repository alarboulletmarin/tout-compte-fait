import { useId, useRef, useState, type FormEvent } from 'react'
import { Redirect, useLocation } from 'wouter'
import {
  accountInUse,
  ownCharges,
  removeAccount,
  routeOf,
  type PersonalAccount,
  type PersonalAccountKind,
} from '../domain/personal'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { Checkbox } from '../ui/Checkbox'
import { TrashIcon } from '../ui/icons'
import { FieldError } from '../ui/Notes'
import { FormHeader } from '../ui/Screens'
import { Sheet } from '../ui/Sheet'
import { useToast } from '../ui/Toast'
import { upsert, usePersonal } from './personalCommon'
import { KindIcon } from './PersonalScreen'

const KINDS: PersonalAccountKind[] = ['current', 'savings', 'investment']
const LIST = '/accounts/list'

export function AccountForm({ id }: { id?: string }) {
  const existing = usePersonal().personal.accounts.find((a) => a.id === id)
  if (id && !existing) return <Redirect to={LIST} replace />
  return <Form existing={existing} />
}

function Form({ existing }: { existing?: PersonalAccount }) {
  const { t } = useI18n()
  const { personal, change } = usePersonal()
  const [, navigate] = useLocation()
  const ids = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const isMain = existing?.id === personal.main
  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState<PersonalAccountKind>(existing?.kind ?? 'savings')
  const [main, setMain] = useState(isMain)
  const [deleting, setDeleting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const text = t.personal.accountForm
  const error = submitted && !name.trim()
  const locked = existing !== undefined && accountInUse(personal, existing.id)

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!name.trim()) return nameRef.current?.focus()
    const account = { id: existing?.id ?? crypto.randomUUID(), name: name.trim(), kind }
    change((p) => ({
      ...p,
      accounts: upsert(p.accounts, account),
      main: kind === 'current' && main ? account.id : p.main,
    }))
    navigate(LIST, { replace: true })
  }

  return (
    <form className="screen charge-form" onSubmit={submit} noValidate>
      <FormHeader title={existing ? text.editTitle : text.newTitle} close={LIST} />
      <main className="charge-form__body">
        <div className={`charge-form__fields${submitted ? ' charge-form__fields--checked' : ''}`}>
          <div className="field">
            <label htmlFor={`${ids}-name`} className="field__label">
              {text.name}
            </label>
            <input
              id={`${ids}-name`}
              ref={nameRef}
              className="input"
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              placeholder={text.placeholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={error}
              aria-describedby={error ? `${ids}-error` : undefined}
            />
            {error && <FieldError id={`${ids}-error`}>{text.error}</FieldError>}
          </div>
          <fieldset className="fieldset" disabled={locked}>
            <legend className="field__label legend">{text.kind}</legend>
            <div className="segmented segmented--wrap">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className="segment"
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                >
                  <KindIcon kind={k} />
                  {t.personal.accounts.kinds[k]}
                </button>
              ))}
            </div>
            <p className="caption-13">{locked ? text.kindLocked : text.hints[kind]}</p>
          </fieldset>
          {/* Le principal le reste tant qu'un autre ne prend pas sa place */}
          {kind === 'current' && (
            <Checkbox checked={main} onChange={setMain} disabled={isMain}>
              {text.main}
            </Checkbox>
          )}
        </div>
        <div className={`charge-form__foot${existing ? ' charge-form__foot--edit' : ''}`}>
          <button type="submit" className="button button--primary">
            {existing ? text.save : text.add}
          </button>
          {existing && !isMain && (
            <button
              type="button"
              className="button-link button-link--danger"
              onClick={() => setDeleting(true)}
            >
              <TrashIcon />
              {text.delete}
            </button>
          )}
        </div>
      </main>
      {existing && deleting && (
        <DeleteSheet account={existing} onClose={() => setDeleting(false)} />
      )}
    </form>
  )
}

function DeleteSheet(props: { account: PersonalAccount; onClose: () => void }) {
  const { t } = useI18n()
  const { charges } = useStore()
  const { personal, change } = usePersonal()
  const [, navigate] = useLocation()
  const toast = useToast()
  const { id, name } = props.account
  const text = t.personal.accountForm
  const moves = personal.moves.filter((m) => m.from === id || m.to === id).length
  const routed = ownCharges(personal, charges).filter((c) => routeOf(personal, c.id) === id).length

  function confirm() {
    const before = personal
    change((p) => removeAccount(p, id))
    navigate(LIST, { replace: true })
    toast({
      message: text.deleted(name),
      // Le toast part au premier changement d'écran : rien d'autre n'a bougé entre-temps
      action: { label: t.undo, run: () => change(() => before) },
    })
  }

  return (
    <Sheet open onClose={props.onClose} labelledBy="delete-account">
      <div className="stack stack--6">
        <h2 id="delete-account" className="sheet__title">
          {text.deleteTitle(name)}
        </h2>
        <p className="sheet__text">{text.deleteText(moves, routed)}</p>
      </div>
      <div className="stack stack--8">
        <button type="button" className="button button--danger" onClick={confirm}>
          {t.deletion.confirm}
        </button>
        <button type="button" className="button-plain" onClick={props.onClose} data-autofocus>
          {t.deletion.cancel}
        </button>
      </div>
    </Sheet>
  )
}
