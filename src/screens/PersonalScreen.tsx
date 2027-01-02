import type { ReactNode } from 'react'
import { Link, useLocation } from 'wouter'
import type { PersonalAccountKind } from '../domain/personal'
import { useI18n } from '../i18n/i18n'
import { useStore } from '../storage/store'
import { CardIcon, CurveIcon, SafeIcon } from '../ui/icons'
import { TabScreen } from '../ui/Screens'

const ICONS = { current: CardIcon, savings: SafeIcon, investment: CurveIcon }

/** Une icône par type de compte : les formes pleines désignent déjà les membres. */
export function KindIcon({ kind }: { kind: PersonalAccountKind }) {
  const Icon = ICONS[kind]
  return <Icon size={18} />
}

/** Les trois vues de « Mes comptes », sous le même onglet. */
export function PersonalScreen(props: { title: string; className?: string; children: ReactNode }) {
  const { t, monthTitle } = useI18n()
  const { month } = useStore()
  const [location] = useLocation()
  const views = [
    ['/accounts', t.personal.tabs.transfers],
    ['/accounts/list', t.personal.tabs.accounts],
    ['/accounts/goals', t.personal.tabs.goals],
  ] as const
  return (
    <TabScreen
      title={t.personal.kicker}
      kicker={monthTitle(month)}
      className={`accounts ${props.className ?? ''}`}
    >
      <h1 className="visually-hidden">{props.title}</h1>
      <nav className="segmented" aria-label={t.personal.kicker}>
        {views.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="segment"
            aria-current={location === href ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {props.children}
    </TabScreen>
  )
}
