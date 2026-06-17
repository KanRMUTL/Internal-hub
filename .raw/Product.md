# Product Documentation — Polls

> A two-file pack for porting the **Polls** product to a new codebase.
> - **PRODUCT.md** (this file) — what the product is, who uses it, and what every screen does.
> - **ARCHITECTURE.md** — how the system is wired, what the data model enforces, and what is intentionally *non-default* for a Next.js / Supabase app.

---

## 1. One-paragraph product summary

Polls is a lightweight, multi-tenant voting app. A logged-in owner creates a poll (single or multiple choice, 2–20 options, public or members-only, optional open/close window, optional live updates). Anyone with the link can vote — anonymously by giving a display name, or as the logged-in account — but never twice on the same poll. Results can be hidden, shown after voting, or shown only after close. Owners see real-time tallies plus a per-voter breakdown; everyone else sees aggregated bars. Two locales (Thai default, English) and eight themes are first-class.

---

## 2. Actors

| Actor | Auth | Can do |
|---|---|---|
| **Anonymous visitor** | none | View public polls; cast an anonymous vote (must supply a name); view results if poll settings allow. |
| **Voter (signed-in)** | email+password or Google | Everything anonymous can do, plus vote on members-only polls. Each user gets one vote per poll. |
| **Owner (poll creator)** | required | Create / edit / close / reopen / delete their own polls; view per-voter list; access analytics view. |
| **Admin / moderator** | _(not modeled in v1)_ | No global admin role. Moderation is per-owner. |

---

## 3. Page inventory

All routes are locale-prefixed. Default locale is `th`; both locales are always served at `/<locale>/...`. The first segment is a `next-intl` route; middleware injects the default locale when missing.

| URL | Layout / guard | Purpose |
|---|---|---|
| `/{locale}/` | `(public)` — anonymous | Marketing landing page. Hero, primary CTA to create a poll, secondary CTA to explore, an embedded non-interactive sample poll, and a "recent public polls" list (up to 5). |
| `/{locale}/explore` | `(public)` — anonymous | Searchable list of all `status=open` + `visibility=public` polls. Filter bar: keyword (websearch over title+description), type (single/multiple), `from` date. |
| `/{locale}/p/[slug]` | `(public)` — anonymous, but may gate on auth | The voter-facing page. Renders vote form OR results, depending on poll settings + viewer state. Includes a share card (link + QR + copy button) at the bottom. |
| `/{locale}/p/[slug]/results` | `(public)` — anonymous | Full-screen results view. Hidden until close if `allow_results = 'after_close'`. Shows the per-voter list only to the owner. |
| `/{locale}/login` | `(auth)` — anonymous only | Email+password sign-in form, plus a "Continue with Google" OAuth button. Honors `?returnTo=`. |
| `/{locale}/signup` | `(auth)` — anonymous only | Email+password sign-up (creates auth user + email confirmation email). "Continue with Google" mirrors login. |
| `/{locale}/forgot-password` | `(auth)` — anonymous only | Email entry; sends a Supabase recovery email. |
| `/{locale}/auth/callback` (GET) | `(auth)` — route handler | OAuth + recovery code exchange. Bounces back to `returnTo` (or `/account` for recovery). |
| `/{locale}/dashboard` | `(dashboard)` — auth required | "My Polls" list with All / Open / Closed tabs and a "+ New Poll" CTA. |
| `/{locale}/dashboard/new` | `(dashboard)` — auth required | Poll creation form (title, description, options 2–20, type, visibility, results mode, voter-list visibility, realtime toggle). |
| `/{locale}/dashboard/polls/[id]` | `(dashboard)` — auth required, owner only | Manage a single poll. View public link, jump to analytics, close / reopen, delete. |
| `/{locale}/dashboard/polls/[id]/analytics` | `(dashboard)` — auth required, owner only | Tallies + per-voter list with the option each voter picked. |
| `/{locale}/account` | `(dashboard)` — auth required | Edit display name. Email is read-only. Theme reminder card. |

A single shared header (`SiteHeader`) and footer (`SiteFooter`) wrap everything. The header shows logo, Explore link, Dashboard link (when signed in), Locale switcher, Theme switcher, and either a Sign-out form or a Sign-in button.

---

## 4. Feature catalog

### 4.1 Authentication
- **Email + password sign-up** with display_name collected at signup. Server action creates the Supabase auth user; a `handle_new_user` DB trigger creates the matching `profiles` row.
- **Email confirmation** required before sign-in succeeds (Supabase default). A confirmation email links to `/auth/callback`.
- **Email + password sign-in.** Honors `?returnTo=`. The form is wrapped in `<Suspense>` because it reads `useSearchParams`.
- **OAuth (Google)** via `signInWithOAuth`; on success Supabase redirects to `/auth/callback?returnTo=...`, which exchanges the code and 302s to the return target.
- **Forgot password** triggers a Supabase recovery email; the link points to `/auth/callback?type=recovery`, which redirects to `/account`.
- **Sign-out** is a plain HTML form POSTing to the (intentionally minimal) sign-out path; the server action calls `signOut()` and redirects to `/`.

### 4.2 Polls — create
A logged-in user fills a single form:
- Title (1–200 chars), optional description (≤ 2000).
- 2–20 options; rows are reorderable implicitly by `position`; "add option" caps at 20; "remove" floor at 2.
- Type: `single` or `multiple` (radio).
- Visibility: `public` (anyone with the link) or `members_only` (must be signed in).
- `allow_results`: `always` | `after_vote` | `after_close`.
- `show_voters`: `public` (everyone sees the per-voter list) or `owner_only`.
- `realtime_enabled`: toggle for the live-updates channel.
- Optional `starts_at` / `ends_at` (ISO datetimes); DB enforces `ends_at > starts_at` when both set.

Submission calls the `createPollAction` server action which:
1. Validates with Zod (`createPollSchema`).
2. Generates a slug (`<title-slug>-<4char-random>`; up to 32 chars + `-xxxx`).
3. Inserts the `polls` row, then the `poll_options` rows in one transaction-like pair (options failure triggers a compensating delete).
4. Returns the slug; the form does `router.push('/' + locale + '/p/' + slug)`.

### 4.3 Polls — manage (owner)
- **Status toggle**: `open` ↔ `closed` via the same `updatePollAction` with a `status` patch.
- **Delete**: cascades through `poll_options` and `votes` (FK `on delete cascade`).
- **Owner-only views**: `/dashboard/polls/[id]` (status + actions) and `/dashboard/polls/[id]/analytics` (full tally + per-voter list).
- The analytics view reuses the public results component but always passes `showVoterList`.

### 4.4 Polls — discover
- Landing page surfaces up to 5 most recent public+open polls.
- `/explore` shows up to 50 public+open polls with three filters:
  - `q` → Postgres `textSearch` (`websearch`, `simple` config) over an indexed `tsvector(title || description)`.
  - `type` → `single` / `multiple`.
  - `from` → `created_at >= from`.

### 4.5 Voting
- Anonymous flow requires `voterName` (1–50 chars); the form refuses to submit otherwise.
- A `localId` is stored in `localStorage` (`vs_voter_id`) on first visit and used to derive a server-side fingerprint.
- A per-poll cookie `vs_voted_<slug>=1` is set on success and used by the public page to decide whether to reveal results in `after_vote` mode.
- The server action:
  1. Validates the input with Zod (`castVoteSchema` — slug regex, UUID array, name optional, `isAnonymous` flag).
  2. Applies **rate limiting** (in-memory, 30 votes / hour / IP) for anonymous votes.
  3. Re-checks poll state (`status='open'`, `starts_at` in the past or null, `ends_at` in the future or null).
  4. For `single` polls, refuses more than one option.
  5. Verifies the option ids belong to the poll.
  6. Re-checks `members_only` / `public` rules + the `voterName` requirement for public anonymous votes.
  7. Dupe-checks: for signed-in voters, looks for an existing `voter_user_id` row; for anonymous, looks for an existing `voter_fingerprint` row.
  8. Inserts one row per chosen option. The DB also has a unique index on `(poll_id, voter_user_id)` and a `check` constraint `(voter_user_id is not null) or (voter_name is not null)`. A `23505` violation surfaces as `ALREADY_VOTED`.
  9. Revalidates the public page and the results page.

### 4.6 Results & live updates
- A `ResultsChart` component is shared by the public page, the `/results` page, and the analytics page. It tallies votes client-side and sorts options by descending count.
- A `ResultBar` animates count and width when the bar scrolls into view (700 ms, ease-out-quart, `IntersectionObserver`).
- For polls with `realtime_enabled`, the component subscribes to a Supabase Realtime channel:
  ```
  supabase.channel(`poll-${slug}`)
        .on('postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'votes', filter: `poll_id=eq.${pollId}` },
            () => load())
        .subscribe();
  ```
  Migration `20260604000006_realtime.sql` adds `public.votes` to the `supabase_realtime` publication.

### 4.7 Results visibility logic
The page-level helper resolves three cases (in order):
1. `allow_results='always'` → show.
2. `status='closed' && allow_results='after_close'` → show.
3. `allow_results='after_vote'` → show if (a) signed-in user has a `votes` row for this poll, **or** (b) the per-slug cookie `vs_voted_<slug>=1` is set.

For anonymous users with `after_vote`, the cookie is the only signal the server can trust. The cookie is a UX hint, not a security boundary — the server-side dupe check (fingerprint or user id) is the real gate.

### 4.8 Sharing
The public page includes a `PollShare` block:
- The current URL (resolved via `useSyncExternalStore` to avoid SSR/client mismatch).
- A read-only `<Input>` showing the URL.
- A "Copy" button using `navigator.clipboard`.
- A QR code generated client-side from the `qrcode` package (`toDataURL`, 200 px square, 1-module margin).

### 4.9 Theming
Eight named themes — `coral-{light,dark}`, `teal-{light,dark}`, `sunshine-{light,dark}`, `magenta-{light,dark}` — defined as CSS custom-property palettes in `app/theme.css`. The active theme is the `data-theme` attribute on `<html>`. The `<ThemeSwitcher>` (header) writes:
- `localStorage.theme` (1 year),
- `document.cookie` `theme=…; path=/; max-age=…; SameSite=Lax` (1 year),
- `document.documentElement.dataset.theme`.

The `<ThemeProvider>` (root layout) reads the cookie on the server so the initial paint is themed (no flash). A custom `theme:change` event keeps `<ThemeProvider>` in sync with `<ThemeSwitcher>` when the user picks a new theme client-side.

### 4.10 Localization
- `lib/i18n/config.ts` exports `locales = ['th', 'en']` and `defaultLocale = 'th'`.
- `lib/i18n/request.ts` is the `next-intl` request config; it loads `messages/<locale>.json` dynamically.
- `next.config.ts` wires `createNextIntlPlugin('./lib/i18n/request.ts')` to make `next-intl` work with the App Router.
- `middleware.ts` runs `createMiddleware({ locales, defaultLocale, localePrefix: 'always' })`. Matcher excludes `api`, `_next`, and any path containing a `.`.
- The `<LocaleSwitcher>` in the header renders `TH/EN` pills that link to `/{locale}/<rest of path>`.
- `lib/time.ts#relativeTime` uses `Intl.RelativeTimeFormat` with the active locale and `numeric: 'auto'` so Thai and English both produce natural strings (e.g. `เมื่อวาน`, `yesterday`).
- Translation files live in `messages/en.json` and `messages/th.json`. Every key is namespaced (`nav`, `auth.login`, `pollForm`, `vote.error.*`, etc.).

### 4.11 Account management
- A signed-in user can change their `display_name` (2–50 chars).
- Email is locked (the input is `readOnly` and visually muted).
- The page also reminds the user that theme is sticky per device.

### 4.12 Test coverage
- **Unit (Vitest, jsdom):** `theme`, `time.relativeTime`, `fingerprint`, `rate-limit`, `slug`, plus `auth` / `poll` / `vote` schema validation. All cover happy paths and edge cases (invalid input, missing cookies, Thai locale, `numeric: 'auto'`).
- **E2E (Playwright, single Chromium):** landing renders, explore loads, login form has both Google + email.

---

## 5. User-flow index (canonical happy paths)

### 5.1 Sign up → confirm → create poll → share → vote
1. Visitor lands on `/{locale}/`.
2. Clicks "Create a poll" → `/dashboard/new` (auth middleware redirects to `/login?returnTo=/dashboard/new`).
3. Submits signup → confirmation email → clicks link → `/auth/callback?type=signup` → bounces to `/dashboard/new`.
4. Fills the form, submits → server action inserts poll + options → `router.push('/<locale>/p/<slug>')`.
5. Owner copies the link or downloads the QR. The `PollShare` component rehydrates the URL client-side.
6. A second user opens the link. If the poll is `public`, they vote anonymously (name + option). If `members_only`, they must sign in first.
7. The server action rate-limits anonymous votes per IP, fingerprint-dupe-checks, and inserts.
8. If `realtime_enabled` is on, both the owner's open page and any other open voter page receive the new `INSERT` event on the `votes` channel and re-tally.

### 5.2 Owner closes a poll
1. Owner visits `/dashboard/polls/<id>`.
2. Submits the "Close poll" form → `closePollAction(id)` → `updatePollAction(id, { status: 'closed' })`.
3. Page rerenders; toggle now shows "Reopen poll".
4. The public page now renders results (if `allow_results='after_close'`) or continues to show the form (`after_close` is *not* "block voting"; it gates results. To block voting, the owner would have to delete the poll — the `close` action does not currently reject new votes after close, see ARCHITECTURE.md §6 for the gap).

### 5.3 Forgot password
1. Visitor hits `/forgot-password`, types an email.
2. `forgotPasswordAction` calls `resetPasswordForEmail` with `redirectTo = <origin>/auth/callback?type=recovery`.
3. User clicks the email link → `/auth/callback?type=recovery` → `auth.exchangeCodeForSession` → 302 to `/<locale>/account`.
4. The user changes their display name (or just navigates away — the password has been reset in the meantime).

---

## 6. Non-functional characteristics

- **Time zone handling:** All timestamps are `timestamptz` in the DB. The public page formats `ends_at` with `toLocaleString()` (browser locale). The result chart uses server-side `Intl.RelativeTimeFormat`.
- **Accessibility:** Visible focus rings via `:focus-visible` + `var(--focus-ring)`. `<fieldset>`/`<legend>` on option groups. `aria-label` on icon buttons. `aria-current` on the active locale pill. `prefers-reduced-motion` disables non-essential transitions and animations (live-dot ping, result bar fill).
- **Performance budget:**
  - Landing / Explore / Dashboard are server-rendered with the anon Supabase client (`@supabase/ssr` cookies).
  - Only the vote form, results chart, theme switcher, locale switcher, and filter bar are `'use client'`.
  - Realtime subscription is opt-in per poll.
- **Security model:**
  - Row Level Security (RLS) on every table.
  - Server actions are the only mutators; they re-validate with Zod.
  - Anonymous votes are fingerprinted (`SHA-256(localId|ip|ua)`) so the same browser on the same network cannot vote twice.
  - The `vs_voted_<slug>` cookie is a *display* hint, never trusted for authorization.
  - A `service` Supabase client exists (`lib/supabase/service.ts`) for background jobs that need to bypass RLS. As of v1 it is **not** invoked from any route or action — it is included for future admin tooling.
- **Internationalization:** Every user-facing string goes through `next-intl` (`getTranslations` for RSC, `useTranslations` for client). Hard-coded "Open"/"Closed" labels remain in some places (notably the manage page and the dashboard list badges) — these are known gaps.
