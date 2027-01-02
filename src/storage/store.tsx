import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { initialData, type AppData } from '../domain/data'
import type { Personal } from '../domain/personal'
import { carryForward, monthContent, recordMonth } from '../domain/history'
import { chargesIn, dayOf, monthOfDay } from '../domain/schedule'
import { computeSplit, type Split } from '../domain/split'
import type { Charge, Day } from '../domain/types'
import { clearAll, loadData, loadPersonal, saveData, savePersonal } from './db'

interface Store {
  /** Le foyer, les charges et les catégories du mois affiché. */
  data: AppData
  /** Les données entières, même sous MonthView. */
  all: AppData
  /** Aujourd'hui, à l'horloge de l'appareil. */
  today: Day
  /** Le mois affiché : le mois courant, sauf sous MonthView. */
  month: string
  /** Les charges qui comptent ce mois-là ; `data.charges` a aussi celles qui n'ont pas commencé. */
  charges: readonly Charge[]
  split: Split
  /** Premier lancement : rien n'a encore été enregistré sur l'appareil. */
  fresh: boolean
  /** Applique une modification et l'enregistre sur l'appareil, avec le mois courant de l'historique. */
  update: (change: (data: AppData) => AppData) => void
  /** « Mes comptes », gardés à part du foyer ; null tant qu'ils ne sont pas créés. */
  personal: Personal | null
  updatePersonal: (change: (personal: Personal | null) => Personal | null) => void
  /** Efface tout de l'appareil et revient au premier lancement. */
  reset: () => Promise<void>
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  // dirty : modifié depuis le chargement, donc à enregistrer
  | {
      status: 'ready'
      data: AppData
      fresh: boolean
      dirty: boolean
      personal: Personal | null
      personalDirty: boolean
    }

const StoreContext = createContext<Store | null>(null)

export function StoreProvider(props: {
  children: ReactNode
  fallback: (status: 'loading' | 'error') => ReactNode
  onSaveError: () => void
}) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [today, setToday] = useState(dayOf)

  useEffect(() => {
    // Un chargement annulé (effet rejoué en mode strict) ne doit rien appliquer
    let active = true
    Promise.all([loadData(), loadPersonal()]).then(
      ([data, personal]) => {
        if (!active) return
        setState({
          status: 'ready',
          // Mois sans ouverture de l'app : reconduits en mémoire, écrits à la prochaine sauvegarde
          data: data ? carryForward(data, monthOfDay(dayOf())) : initialData(),
          fresh: data === null,
          dirty: false,
          personal,
          personalDirty: false,
        })
      },
      () => active && setState({ status: 'error' }),
    )
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    // L'app reste ouverte des jours en arrière-plan : au retour, la date et le mois se remettent à jour
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      const day = dayOf()
      setToday(day)
      setState((s) => {
        if (s.status !== 'ready' || s.fresh) return s
        const data = carryForward(s.data, monthOfDay(day))
        return data === s.data ? s : { ...s, data }
      })
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [])

  const { onSaveError } = props
  const data = state.status === 'ready' ? state.data : null
  const fresh = state.status === 'ready' && state.fresh
  const dirty = state.status === 'ready' && state.dirty
  useEffect(() => {
    // Rien à écrire tant que rien n'a changé depuis le chargement
    if (!data || !dirty) return
    saveData(data).then(() => {
      // Demande au navigateur de ne pas effacer ces données pour faire de la place ;
      // un refus ne change rien à l'enregistrement
      navigator.storage?.persist?.().catch(() => {})
    }, onSaveError)
  }, [data, dirty, onSaveError])

  const personal = state.status === 'ready' ? state.personal : null
  const personalDirty = state.status === 'ready' && state.personalDirty
  useEffect(() => {
    if (personalDirty) savePersonal(personal).catch(onSaveError)
  }, [personal, personalDirty, onSaveError])

  const update = useCallback((change: (data: AppData) => AppData) => {
    setState((s) =>
      s.status === 'ready'
        ? {
            ...s,
            data: recordMonth(change(s.data), monthOfDay(dayOf())),
            fresh: false,
            dirty: true,
          }
        : s,
    )
  }, [])

  const updatePersonal = useCallback((change: (personal: Personal | null) => Personal | null) => {
    setState((s) =>
      s.status === 'ready' ? { ...s, personal: change(s.personal), personalDirty: true } : s,
    )
  }, [])

  const reset = useCallback(async () => {
    await clearAll()
    // Retour au premier lancement : rien à réécrire
    setState({
      status: 'ready',
      data: initialData(),
      fresh: true,
      dirty: false,
      personal: null,
      personalDirty: false,
    })
  }, [])

  const store = useMemo(() => {
    if (!data) return null
    const month = monthOfDay(today)
    const charges = chargesIn(data.charges, month)
    const split = computeSplit(data.household, charges)
    return {
      data,
      all: data,
      today,
      month,
      charges,
      split,
      fresh,
      update,
      personal,
      updatePersonal,
      reset,
    }
  }, [data, today, fresh, update, personal, updatePersonal, reset])

  if (!store) return props.fallback(state.status === 'error' ? 'error' : 'loading')
  return <StoreContext.Provider value={store}>{props.children}</StoreContext.Provider>
}

/**
 * Montre un autre mois aux écrans de lecture (virements, détail) : gardé, ou projeté s'il est à venir.
 * Ils le lisent comme les données courantes. Lecture seule : aucun contrôle qui modifie n'y a sa place.
 */
export function MonthView(props: { month: string; children: ReactNode }) {
  const store = useStore()
  const { month } = props
  const view = useMemo<Store>(() => {
    const { household, charges, categories } = monthContent(store.all, month)
    const data = { ...store.all, household, charges, categories }
    return { ...store, data, month, charges, split: computeSplit(household, charges) }
  }, [month, store])
  return <StoreContext.Provider value={view}>{props.children}</StoreContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore hors de StoreProvider')
  return store
}
