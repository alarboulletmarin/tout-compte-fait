import { at } from '../domain/at'
import type { Done } from '../domain/data'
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
  const { data, split, month, today, update } = useStore()
  const name = at(useNames(), index)
  const { id } = at(data.household.members, index)
  return (
    <MarkButton
      name={name}
      amount={transferOf(split, index)}
      done={data.history[month]?.done?.[id]}
      current={month === monthOfDay(today)}
      onChange={(mark) => update((d) => markDone(d, month, id, mark))}
    />
  )
}

/** « Marquer comme viré », puis la coche et le jour ; un second appui annule. */
export function MarkButton(props: {
  name: string
  amount: number
  done: Done | undefined
  /** Mois courant : la marque peut changer. */
  current: boolean
  onChange: (mark: Done | null) => void
}) {
  const { t, euros, day } = useI18n()
  const { today } = useStore()
  const { name, amount, done, current } = props

  if (!done) {
    if (!current || amount === 0) return null
    return (
      <button
        type="button"
        className="mark"
        aria-label={t.month.markOf(name)}
        onClick={() => props.onChange({ day: today, amount })}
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
      onClick={() => props.onChange(null)}
    >
      {content}
    </button>
  )
}
