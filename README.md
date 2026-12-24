# CAMP

Four pages of bento tiles — Today, Work & study, Money and Wellbeing, each tile sized by how much it matters — that keep your days on track, whether you study, work or both. It answers the questions you ask every day:

| Question | Tile |
| --- | --- |
| Is anything on fire? What should I do first? | **Briefing** (the hero tile) — ranked alerts (overdue work, upcoming exams, overspending, low sleep, habits about to break). Click one and the tile with the detail lights up |
| What's next, and where? | **Up next** + **Schedule** — live "Now / Next" countdown; any day's classes and events |
| What does my week look like? | **Timetable** — Mon–Fri time grid (weekends appear when busy), coloured by course, with a now-line; click a class to open that day in **Schedule** |
| Am I on top of my work? | **Due in 48h**, **Tasks** — every deadline, soonest first |
| Can I afford this? | **Budget**, **Where it went**, **Recent spending** — weekly budget with pace marker, per-day allowance, spending by category, recent expenses |
| Am I looking after myself? | **Sleep**, **Daily check-in**, **Daily tasks** — 7-night sleep chart vs. goal, 10-second daily check-in (sleep, water, exercise, mood), and daily tasks with streaks: current, best-ever, next milestone, a warning when today is still open, and a "perfect days" streak for days everything got done |

Everything is stored locally in your browser (`localStorage`). Nothing is uploaded.
It opens with sample data — use **Settings → Start empty** to begin with your own.

On the first visit a short guide walks through the board one step at a time (welcome, briefing, navigation, Add, search, settings); replay it from **Settings → About** or by searching for "tour".

**Settings → Preferences → I use CAMP for** sets who the board is for: *Studying*, *Work*, *Work and study* or *Everyday life*. It changes the wording (Assignments, Tasks or To-dos; Study, Work or Plans) and shows courses and classes only to people who study.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + integration tests
npm run coverage   # coverage report
npm run build      # type-check + production build
```

## Sign-up first

Everyone creates a CAMP account (or signs in) before the board and the first-run guide open. The welcome screen offers:

- **Continue with Google**, or
- **email and password**, confirmed with a 6-digit code sent to that email. Signing in on a new device may ask for a code too.

Accounts run on [Clerk](https://clerk.com), installed from the Vercel Marketplace, which sets `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (public) and `CLERK_SECRET_KEY` (server-only, never sent to the browser) on the Vercel project. Only the publishable key is exposed to the app (`envPrefix` in `vite.config.ts`). For local work, pull it with:

```bash
vercel env pull .env.development.local --environment development
```

Without the key there is no sign-up screen and the board opens as before. Google returns to `/sso-callback`, which `vercel.json` serves from the app. The board itself still lives only in this browser; the account is for signing in. Settings → Account shows who is signed in and signs out.

The Clerk instance is a development instance (`pk_test_`, a "development keys" note in the console, usage limits). Production mode needs your own domain, set up in the Clerk dashboard.

## Older profile sign-in

Without Clerk configured, the profile button at the bottom of the side bar opens **Settings → Account**, with exactly two ways in:

- **Continue with Google**: Gmail, or a work or school Google account.
- **Continue with Microsoft**: Outlook, or a work or school Microsoft 365 account.

Signing in reads only your name and email (Google: `openid email profile`, and the token is revoked straight after; Microsoft: `User.Read`). CAMP keeps the name, email and provider in this browser, uses your first name in the greeting, and shows your initial in the sidebar. Signing out keeps your dashboard data. Each option uses the same client ID as the Google Calendar or Microsoft setup below; until that's set, the option shows as not set up.

## Outlook

The **Outlook** tile on the board shows your inbox's unread count and the six newest messages (sender, subject, time). Each one opens in Outlook on the web. It reads message headers only (`Mail.ReadBasic`: no bodies, no attachments, no sending). Mail stays in memory and is never saved. It uses the Microsoft app registration below: add `Mail.ReadBasic` to its permissions, then press **Connect Outlook** on the tile (or in **Settings → Connections**).

## Microsoft Teams assignments

Assignments set in Teams can sync into **Assignments & to-dos**: due dates convert to your local time, hand-in status ("submitted", "returned") marks them done, and each one gets a link back to Teams. Classes are matched to your courses by code ("CS 201 – Data Structures" → CS201). Ticking one off here sticks even if Teams still says "working". Disconnecting removes the imported tasks and changes nothing in Teams.

It is **off until you configure it**, because Microsoft requires each app to be registered:

1. Microsoft Entra admin center → **App registrations → New registration**.
2. Platform **Single-page application**, redirect URI `http://localhost:5173` (add your deployed URL later).
3. **API permissions → Microsoft Graph → Delegated**: `User.Read` (Microsoft sign-in), `Mail.ReadBasic` (Outlook), `EduAssignments.ReadBasic`, `EduRoster.ReadBasic` (Teams). Most schools require an admin to grant consent for the Teams ones.
4. Copy `.env.example` to `.env.local`, paste the **Application (client) ID**, restart `npm run dev`.
5. **Settings → Connections → Connect Microsoft Teams.**

Only work/school accounts are supported (Microsoft's Education API doesn't support personal accounts). Sign-in happens in a Microsoft pop-up via MSAL; the app never sees your password. The access token goes only to `graph.microsoft.com`, the permissions are read-only, and assignment data stays in this browser.

## Google Calendar

Events from your **primary Google Calendar** (last week through six weeks ahead) appear in **Schedule** and **Class timetable**, marked "Google Calendar" with a link back. They're managed in Google, so the dashboard offers "open in Google Calendar" instead of delete. All-day, cancelled and declined events are skipped, and so is anything that duplicates a class already on your timetable (e.g. a "CS 201 lecture" event at the same time as your CS201 class). Kinds are guessed from the title ("shift" → Work, "club" → Club, otherwise Appointment).

Off until configured:

1. Google Cloud console → **APIs & Services** → enable **Google Calendar API**.
2. **OAuth consent screen**: add the scopes `openid`, `email`, `profile` (Google sign-in) and `https://www.googleapis.com/auth/calendar.events.readonly`. While the app is in *Testing*, add your Google account as a test user.
3. **Credentials → Create OAuth client ID → Web application**, Authorized JavaScript origin `http://localhost:5173`.
4. Put the client ID in `.env.local` as `VITE_GOOGLE_CLIENT_ID`, restart `npm run dev`.
5. **Settings → Connections → Connect Google Calendar.**

Sign-in uses Google Identity Services (loaded only when you connect). Access is read-only and limited to events. The token stays in memory, never in storage, and is only sent to `www.googleapis.com`. Disconnecting revokes it. Browsers block pop-ups that aren't triggered by a click, so after a page reload your synced events stay put and **Sync now** fetches fresh ones.

## Design

Each page has its own address (`#/study`, `#/money`, `#/wellbeing`; Today is the root), so links, reloads and Back work. Layout is CSS `grid-template-areas` per page: 12 columns on desktop, 6 on tablet, 2 on phones. Tiles adapt to their own width with container queries (the budget goes side-by-side, habits go two-up), and the DOM order stays the reading order for keyboards and screen readers.


Built on Apple's fluid-interface principles, translated for the web:

- **Instant response** — every control gives feedback on pointer-down (`:active` scale), no artificial delays.
- **Springs, not keyframes** — sheets use critically damped springs (no overshoot), are interruptible, and enter/exit along the same path.
- **Momentum projection** — drag a sheet by its handle and flick: dismissal uses the projected resting point (`v/1000 · d/(1−d)`), not the release point.
- **Materials** — on phones the header is a translucent layer content scrolls beneath, with a scroll-edge shadow instead of a hard divider.
- **Typography** — system font; tracking tightens and leading drops as size grows.
- **Accessibility** — honours `prefers-reduced-motion` (cross-fades), `prefers-reduced-transparency` (solid chrome) and `prefers-contrast`; status always pairs an icon with text; charts have keyboard-focusable marks and a screen-reader table.

**Light and dark mode:** the sun/moon button in the sidebar flips between them; **Settings → Appearance** offers System (follows your device, including automatic dark mode at night), Light or Dark. The choice is remembered on this device and applied before the first paint, so dark mode never flashes white, and switching cross-fades where the browser supports it.

Charts follow a validated categorical palette in fixed order (courses past the 8th fold into neutral grey, never cycled) with selected — not inverted — dark-mode steps.

## Structure

```
src/
  domain/      pure logic: time, schedule, tasks, budget, wellbeing, briefing, seed data
  state/       immutable reducer, validated localStorage persistence, store provider
  features/    board/ (grid areas + tile focus) and the tiles per domain (overview, today, study, money, wellbeing) + add/settings sheets
  components/  ui primitives (Sheet, Card, Meter, Field…) and charts
  integrations/        shared connection lifecycle + provider
    teams/             MSAL sign-in, Graph reader, assignment → task mapping
    google/            Google Identity Services sign-in, Calendar reader, event mapping
  hooks/       useNow, useElementWidth
  styles/      tokens → base → components → features
```
