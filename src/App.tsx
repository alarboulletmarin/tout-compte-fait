import { useCallback, useEffect } from 'react'
import { Redirect, Route, Router, Switch, useLocation } from 'wouter'
import { I18nProvider, useI18n } from './i18n/i18n'
import { AccountForm } from './screens/AccountForm'
import { AccountList } from './screens/AccountList'
import { AccountsGate } from './screens/AccountsGate'
import { Categories } from './screens/Categories'
import { ChargeForm } from './screens/ChargeForm'
import { Charges } from './screens/Charges'
import { Dates } from './screens/Dates'
import { Detail } from './screens/Detail'
import { GoalForm } from './screens/GoalForm'
import { Goals } from './screens/Goals'
import { Household } from './screens/Household'
import { InstallHint } from './screens/InstallHint'
import { Month } from './screens/Month'
import { MoveForm } from './screens/MoveForm'
import { News } from './screens/News'
import { Onboarding } from './screens/Onboarding'
import { PersonalTransfers } from './screens/PersonalTransfers'
import { Settings } from './screens/Settings'
import { Year } from './screens/Year'
import { StoreProvider, useStore } from './storage/store'
import { ToastProvider, useToast } from './ui/Toast'
import { UpdatePrompt } from './ui/UpdatePrompt'

export function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <UpdatePrompt />
        <Store />
      </ToastProvider>
    </I18nProvider>
  )
}

function Store() {
  const { t } = useI18n()
  const toast = useToast()
  const onSaveError = useCallback(() => toast({ message: t.saveError }), [toast, t])

  return (
    <StoreProvider
      onSaveError={onSaveError}
      fallback={(status) => (status === 'error' ? <p className="fatal">{t.loadError}</p> : null)}
    >
      <Router base="/app">
        <Routes />
      </Router>
    </StoreProvider>
  )
}

function Routes() {
  const [location] = useLocation()
  const { fresh } = useStore()
  // Chaque écran s'ouvre en haut de page
  // Bloc et non flèche : scrollTo renvoie une promesse sur les navigateurs récents, et un effet ne doit rien renvoyer
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location])

  if (fresh) return <Onboarding />
  return (
    <>
      <InstallHint />
      <Screens />
    </>
  )
}

function Screens() {
  return (
    <Switch>
      {/* Même forme d'une route à l'autre : passer de mois en mois garde l'écran, et le focus */}
      <Route path="/">{() => <Month />}</Route>
      <Route path="/month/:month">{(p) => <Month month={p.month} />}</Route>
      <Route path="/detail">{() => <Detail />}</Route>
      <Route path="/month/:month/detail">{(p) => <Detail month={p.month} />}</Route>
      <Route path="/year">{() => <Year />}</Route>
      <Route path="/year/:year">{(p) => <Year year={p.year} />}</Route>
      <Route path="/dates" component={Dates} />
      <Route path="/charges" component={Charges} />
      <Route path="/charges/new">{() => <ChargeForm />}</Route>
      <Route path="/charges/:id">{(p) => <ChargeForm key={p.id} id={p.id} />}</Route>
      <Route path="/accounts/*?" component={Accounts} />
      <Route path="/household" component={Household} />
      <Route path="/settings" component={Settings} />
      <Route path="/settings/categories" component={Categories} />
      <Route path="/settings/news" component={News} />
      <Route>
        <Redirect to="/" replace />
      </Route>
    </Switch>
  )
}

/** « Mes comptes » : créés d'abord, puis les virements, la liste et les objectifs. */
function Accounts() {
  return (
    <AccountsGate>
      <Switch>
        <Route path="/accounts" component={PersonalTransfers} />
        <Route path="/accounts/list" component={AccountList} />
        <Route path="/accounts/list/new">{() => <AccountForm />}</Route>
        <Route path="/accounts/list/:id">{(p) => <AccountForm key={p.id} id={p.id} />}</Route>
        <Route path="/accounts/moves/new">{() => <MoveForm />}</Route>
        <Route path="/accounts/moves/:id">{(p) => <MoveForm key={p.id} id={p.id} />}</Route>
        <Route path="/accounts/goals" component={Goals} />
        <Route path="/accounts/goals/new">{() => <GoalForm />}</Route>
        <Route path="/accounts/goals/:id">{(p) => <GoalForm key={p.id} id={p.id} />}</Route>
        <Route>
          <Redirect to="/accounts" replace />
        </Route>
      </Switch>
    </AccountsGate>
  )
}
