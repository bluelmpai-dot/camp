import { AnimatePresence, MotionConfig } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { usePages } from './app/usePages'
import { useShortcuts } from './app/shortcuts'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ToastProvider } from './components/feedback/ToastProvider'
import { SoundProvider } from './features/sound/SoundProvider'
import { AuthGate } from './features/auth/AuthGate'
import { greeting, Header, PageIntro } from './components/Header'
import { toISODate } from './domain/time'
import { AddSheet } from './features/add/AddSheet'
import type { AddKind } from './features/add/addKinds'
import { EditProvider } from './features/edit/EditProvider'
import { Board } from './features/board/Board'
import { SideNav, TabBar } from './features/nav/SectionNav'
import { OnboardingTour } from './features/onboarding/OnboardingTour'
import { readTourDone, writeTourDone } from './features/onboarding/tourStorage'
import { CommandSearch } from './features/search/CommandSearch'
import { buildSearchItems, type SearchItem } from './features/search/searchItems'
import { SettingsPage } from './features/settings/SettingsPage'
import { useNow } from './hooks/useNow'
import type { AccountClients } from './integrations/account/account'
import { AccountProvider } from './integrations/account/AccountProvider'
import { defaultAccountClients } from './integrations/account/clients'
import type { ConnectionClient } from './integrations/connection'
import { ConnectionsProvider } from './integrations/ConnectionsProvider'
import { defaultGoogleClient } from './integrations/google/client'
import { defaultOutlookClient } from './integrations/outlook/client'
import { defaultTeamsClient } from './integrations/teams/client'
import { useStore } from './state/StoreProvider'
import { ThemeProvider, useTheme } from './theme/ThemeProvider'

interface AppProps {
  /** Swap in fakes for tests; real clients are decided from env otherwise. */
  readonly teamsClient?: ConnectionClient
  readonly googleClient?: ConnectionClient
  readonly outlookClient?: ConnectionClient
  readonly accountClients?: AccountClients
}

export function App({ teamsClient, googleClient, outlookClient, accountClients }: AppProps = {}) {
  const teams = useMemo(() => teamsClient ?? defaultTeamsClient(), [teamsClient])
  const google = useMemo(() => googleClient ?? defaultGoogleClient(), [googleClient])
  const outlook = useMemo(() => outlookClient ?? defaultOutlookClient(), [outlookClient])
  const accounts = useMemo(() => accountClients ?? defaultAccountClients(), [accountClients])

  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AccountProvider clients={accounts}>
          <ConnectionsProvider teamsClient={teams} googleClient={google} outlookClient={outlook}>
            <ToastProvider>
              <SoundProvider>
                <AuthGate>
                  <Shell />
                </AuthGate>
              </SoundProvider>
            </ToastProvider>
          </ConnectionsProvider>
        </AccountProvider>
      </ThemeProvider>
    </MotionConfig>
  )
}

function Shell() {
  const { state } = useStore()
  const { theme, toggle, setStyle } = useTheme()
  const now = useNow()
  const pages = usePages()
  const [addKind, setAddKind] = useState<AddKind | null>(null)
  const [lastAddKind, setLastAddKind] = useState<AddKind>('Task')
  const [searchOpen, setSearchOpen] = useState(false)
  // First visit: the guide opens as soon as someone arrives; replayable from Settings or search.
  const [tourOpen, setTourOpen] = useState(() => !readTourDone())
  const onSettingsPage = pages.route.page === 'settings'
  const onToday = pages.route.page === 'today'
  const showTour = tourOpen && onToday
  // A first visit through a link to another page still starts on Today, where the guide points.
  const { goHome } = pages
  useEffect(() => {
    if (tourOpen && !onToday) goHome()
  }, [tourOpen, onToday, goHome])

  const openAdd = useCallback((kind: AddKind) => {
    setLastAddKind(kind)
    setAddKind(kind)
  }, [])
  const addLast = useCallback(() => openAdd(lastAddKind), [openAdd, lastAddKind])
  const closeAdd = useCallback(() => setAddKind(null), [])
  const toggleSearch = useCallback(() => setSearchOpen((open) => !open), [])
  const dismissSearch = useCallback(() => setSearchOpen(false), [])
  const startTour = useCallback(() => {
    setSearchOpen(false)
    pages.goHome()
    setTourOpen(true)
  }, [pages])
  const finishTour = useCallback(() => {
    writeTourDone()
    setTourOpen(false)
  }, [])
  const ignore = useCallback(() => {}, [])
  useShortcuts({ onSearch: showTour ? ignore : toggleSearch, onAdd: showTour ? ignore : addLast })

  const items = useMemo(() => (searchOpen ? buildSearchItems(state, now, theme) : []), [searchOpen, state, now, theme])
  const run = useCallback(
    ({ target }: SearchItem) => {
      setSearchOpen(false)
      if (target.kind === 'section') pages.jump(target.id)
      else if (target.kind === 'settings') pages.openSettings(target.section)
      else if (target.kind === 'add') addLast()
      else if (target.kind === 'style') setStyle(target.style)
      else if (target.kind === 'tour') startTour()
      else toggle()
    },
    [pages, addLast, toggle, setStyle, startTour],
  )

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="shell">
        <div className="sidebar">
          <Header onSearch={toggleSearch} onAdd={addLast} onSettings={() => pages.openSettings()} />
          <SideNav
            active={pages.active}
            onOpen={pages.openPage}
            settingsOpen={onSettingsPage}
            onProfile={() => pages.openSettings('account')}
          />
        </div>
        {pages.route.page === 'settings' ? (
          <SettingsPage current={pages.route.section} onSection={pages.openSettings} onBack={pages.goHome} onTour={startTour} />
        ) : (
          <main id="main" className="page">
            <PageIntro now={now} title={onToday ? greeting(now, state.settings.name) : pages.title} page={pages.route.page} />
            <ErrorBoundary key={pages.route.page} label="this page">
              <EditProvider today={toISODate(now)}>
                <Board page={pages.route.page} now={now} onAdd={openAdd} onOpen={pages.openTile} />
              </EditProvider>
            </ErrorBoundary>
          </main>
        )}
      </div>
      <TabBar active={pages.active} onOpen={pages.openPage} />
      <AddSheet open={addKind !== null} initialKind={addKind ?? lastAddKind} today={toISODate(now)} onClose={closeAdd} />
      <AnimatePresence>{searchOpen && <CommandSearch key="search" items={items} onDismiss={dismissSearch} onRun={run} />}</AnimatePresence>
      {showTour && <OnboardingTour onDone={finishTour} />}
    </>
  )
}
