import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { at } from '../domain/at'
import { initialPersonal } from '../domain/personal'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { FieldError, InfoNote } from '../ui/Notes'
import { TabScreen } from '../ui/Screens'
import { Shape } from '../ui/Shape'
import { useNames } from './common'

/** Ouvre « Mes comptes » quand ils existent et que leur propriétaire est dans le foyer. */
export function AccountsGate({ children }: { children: ReactNode }) {
  const { data, personal } = useStore()
  const owned = personal && data.household.members.some((m) => m.id === personal.owner)
  return owned ? children : <Setup />
}

/** Premier passage : qui l'on est, et le compte qui reçoit le revenu. */
function Setup() {
  const { t } = useI18n()
  const { data, personal, updatePersonal } = useStore()
  const { members } = data.household
  const names = useNames()
  const ids = useId()
  const [owner, setOwner] = useState(0)
  const [name, setName] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const text = t.personal.setup
  // Le propriétaire a quitté le foyer : ses comptes restent, il dit seulement qui il est
  const error = !personal && submitted && !name.trim()

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    const { id } = at(members, owner)
    if (personal) return updatePersonal((p) => p && { ...p, owner: id })
    if (!name.trim()) return document.getElementById(`${ids}-main`)?.focus()
    updatePersonal(() => initialPersonal(id, name.trim()))
  }

  return (
    <TabScreen title={t.personal.kicker} kicker={t.personal.kicker} className="accounts">
      <form className="stack accounts__setup" onSubmit={submit} noValidate>
        <div className="stack stack--10">
          <h1 className="onboarding__title">{text.title}</h1>
          <p className="onboarding__intro">{text.intro}</p>
        </div>
        {personal && <InfoNote strong>{text.ownerGone}</InfoNote>}
        <fieldset className="fieldset">
          <legend className="field__label legend">{text.who}</legend>
          <div className="segmented segmented--wrap">
            {members.map((m, i) => (
              <button
                key={m.id}
                type="button"
                className="segment"
                aria-pressed={owner === i}
                onClick={() => setOwner(i)}
              >
                <Shape of={i} />
                {names[i]}
              </button>
            ))}
          </div>
        </fieldset>
        {!personal && (
          <div className="field">
            <label htmlFor={`${ids}-main`} className="field__label">
              {text.main}
            </label>
            <input
              id={`${ids}-main`}
              className="input"
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              placeholder={text.mainPlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={error}
              aria-describedby={error ? `${ids}-main-error` : undefined}
            />
            {error && (
              <FieldError id={`${ids}-main-error`}>{t.personal.accountForm.error}</FieldError>
            )}
          </div>
        )}
        <button type="submit" className="button button--primary">
          {personal ? text.keep : text.start}
        </button>
        <p className="onboarding__local">{text.private}</p>
      </form>
    </TabScreen>
  )
}
