import { at } from '../domain/at'
import { markDone } from '../domain/history'
import { monthOfDay } from '../domain/schedule'
import { transferOf } from '../domain/split'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { CheckIcon } from '../ui/icons'
import { Amounts } from '../ui/Amounts'
import { useNames } from './common'

/** Le virement d'un membre est-il fait ? Se marque et s'annule dans le mois courant seulement. */
export function MarkDone({ index }: { index: number }) {
  const { t, euros, day } = useI18n()
  const { data, split, month, today, update } = useStore()
  const name = at(useNames(), index)
  const { id } = at(data.household.members, index)
  const amount = transferOf(split, index)
  const done = data.history[month]?.done?.[id]
  const current = month === monthOfDay(today)

  if (!done) {
    if (!current || amount === 0) return null
    return (
      <button
        type="button"
        className="mark"
        aria-label={t.month.markOf(name)}
        onClick={() => update((d) => markDone(d, month, id, { day: today, amount }))}
      >
        {t.month.mark}
      </button>
    )
  }
  const text =
    done.amount === amount
      ? t.month.done(day(done.day))
      : t.month.doneOther(euros(done.amount), day(done.day))
  const content = (
    <>
      <CheckIcon />
      <span>
        <Amounts>{text}</Amounts>
      </span>
    </>
  )
  if (!current) return <p className="mark mark--done">{content}</p>
  return (
    <button
      type="button"
      className="mark mark--done"
      aria-label={t.month.undoOf(name, text)}
      onClick={() => update((d) => markDone(d, month, id, null))}
    >
      {content}
    </button>
  )
}
