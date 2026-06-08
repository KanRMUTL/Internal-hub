# Poll Feature — Design

## Context

`internal-hub` is a lightweight, internal-only web app for teams. Today it ships one feature: a wheel of fortune that picks a random member of a room for standups, design crits, and retros. The product's stated use cases include "design crits, retros, and ad-hoc 'who's up next?' decisions" (see [[Source: PRODUCT.md]]), but only the "who's up next?" case is actually supported. Teams also need a way to **decide between options** (which design variant wins? which retro action first? which time slot for the offsite?) — a complementary, deliberation-mode activity to the wheel's deliberation-free random pick.

This spec adds a **decision poll** feature: a creator defines a question with 2-5 text options and a list of voters; voters cast one vote each within a time window; everyone sees the running tally live. The feature is **top-level** (not scoped to a room) so the same poll can serve a one-off decision without forcing the user to create a room first.

This is also a deliberate expansion of the product's surface area: polls are a **peer** to rooms in the app shell, not a sub-feature. They have their own nav, their own routes, their own data model. The wheel stays exactly as it is.

**Goals:**

1. Let a team decide between options in a meeting, with live results
2. Be synchronous-meeting-friendly (real-time tally, no refresh)
3. Be self-contained — no auth, no room prerequisite, no cross-feature state to set up first
4. Be consistent with the Direction 7 design system (calm, restrained, one teal moment per surface)

**Non-goals (YAGNI for this MVP):**

- Anonymous-by-default, per-vote, or weighted voting
- Multi-select ("pick 2") or ranking ("rank these 3")
- Comments, discussion threads, or reactions on options
- Cross-poll analytics ("how did Option B do across 5 polls?")
- Delete or archive (closed polls live in Firestore forever, matching the room model)
- Notifications / email / push
- Edit after creation (the question, options, voter list, and window are all immutable once the poll is created — matching the room model)

## Decisions already made during brainstorm

| Question                          | Decision                                                                 |
| --------------------------------- | ------------------------------------------------------------------------ |
| Primary purpose                   | Decision polls (not standup, not person-vote)                            |
| Scope in the data model           | Top-level, isolated from rooms — new `/polls` section with sub-routes    |
| Voter identity                    | Per-poll voter list (creator types names in)                             |
| Vote visibility                   | Creator picks **transparent** or **anonymous** at creation               |
| Vote changes                      | One vote per voter, no changes                                           |
| Lifecycle                         | Creator sets `startAt` / `endAt` window; creator can also End-now        |
| Page surface                      | New `/polls` section; top nav gains "Rooms" and "Polls" tabs             |
| Layout for active poll screen     | Side-by-side: vote column + live results column                          |

## Architecture

### FSD layout (FSD-strict, follows the existing `features/fortune` pattern)

```
src/features/poll/
├── ui/
│   ├── PollCard.tsx                 # list card: question, status, time-left, vote count
│   ├── PollList.tsx                 # the /polls list (open + scheduled + closed)
│   ├── PollDetail.tsx               # the /polls/:id screen (vote column + results column)
│   ├── CreatePollForm.tsx           # the /polls/new form
│   ├── VoterSelector.tsx            # "Voting as: Alice v" select
│   ├── OptionTile.tsx               # one option in the vote column
│   ├── OptionResult.tsx             # one option in the result column (label + bar + count)
│   ├── PollStatusBadge.tsx          # open / scheduled / closed pill
│   └── ClosePollButton.tsx          # creator-only "End now" affordance
├── hooks/
│   ├── usePollList.ts               # subscribes to all polls
│   ├── usePoll.ts                   # subscribes to one poll
│   ├── usePollVotes.ts              # subscribes to votes subcollection
│   ├── useCreatePoll.ts             # owns the form submit + validation
│   ├── useCastVote.ts               # writes one vote (idempotent — refuses if already voted)
│   ├── useClosePoll.ts              # sets endAt = now
│   └── useActiveVoter.ts            # localStorage-backed "voting as" for a poll
├── services/
│   ├── createPoll.ts                # writes the poll doc
│   ├── castVote.ts                  # writes the vote subcollection doc
│   └── closePoll.ts                 # updates the poll doc
├── model/
│   ├── pollTypes.ts                 # Poll, PollOption, PollVoter, PollStatus
│   └── pollStatus.ts                # pure: pollStatus(poll, now) -> 'scheduled' | 'open' | 'closed'
├── __tests__/                       # see Testing section
└── index.ts                         # barrel

src/pages/Polls/
├── ui/PollsListPage.tsx
├── ui/PollDetailPage.tsx
├── ui/NewPollPage.tsx
├── ui/index.tsx
└── index.ts
```

`entities/poll/` is **not** created. The `Poll` is feature-owned, not a shared entity. (Matches the existing `entities/room` situation: types live with the feature; the entity only exists for cross-feature re-use, which polls don't need.)

### Firestore shape

```
polls/{pollId}                       # top-level collection
  ├── id: string
  ├── question: string               # 1-140 chars
  ├── options: PollOption[]          # 2-5 options, each { id, label }
  ├── voters: PollVoter[]            # >= 2 voters, each { id, name, color }
  ├── startAt: string                # ISO datetime
  ├── endAt: string                  # ISO datetime, must be > startAt
  ├── visibility: 'transparent' | 'anonymous'   # creator-picked at creation
  ├── createdBy: string              # the name the creator typed (no auth, honor-system)
  ├── createdAt: string              # ISO datetime
  └── updatedAt: string              # ISO datetime

polls/{pollId}/votes/{voterId}       # subcollection — one doc per voter
  ├── voterId: string
  ├── voterName: string              # denormalized so result list doesn't need a join
  ├── optionId: string
  └── castAt: string                 # ISO datetime
```

**Why a subcollection for votes:** the alternative (embedding a `votes: Record<voterId, optionId>` map on the poll doc) hits two problems: (a) concurrent writes from two voters race and last-write-wins can lose data, (b) the doc grows unboundedly. A subcollection gives clean per-voter writes and lets the result view subscribe to just the vote stream it needs.

### Status derivation (pure)

```
pollStatus(poll, now):
  if now < poll.startAt: return 'scheduled'
  if now >= poll.endAt:  return 'closed'
  return 'open'
```

A poll is `closed` either by passing `endAt` naturally or by the creator clicking "End now" (which writes `endAt = now`).

### Things this MVP does NOT include

- No `delete` operation. Closed polls stay in Firestore forever. (YAGNI, consistent with rooms.)
- No edit-after-create on question, options, voter list, or window. (YAGNI, consistent with rooms.)

## Routes & navigation

### New routes (added to `AppRouter` lazy-loaded alongside the existing `/` and `/room/:id`)

```
/                  -> Home                  (existing, unchanged)
/room/:id          -> RoomPage              (existing, unchanged)
/polls             -> PollsListPage         (NEW)
/polls/:id         -> PollDetailPage        (NEW)
/polls/new         -> NewPollPage           (NEW)
```

### App shell change — `widgets/Layout`

The current nav has just the brand + theme toggle. We add a primary nav row with two tabs: **Rooms** (links to `/`) and **Polls** (links to `/polls`).

- Active state: `text: theme.colors.interactive` + a 2px teal underline. No fill, no shadow.
- Inactive state: `text: theme.colors.grey[500]`. Hover lifts to `grey[700]` (or `grey[300]` in dark).
- Keyboard: `Tab` lands on the inactive tab; `←` / `→` switches between tabs (WAI-ARIA tabs pattern; `role="tablist"` / `role="tab"` with `aria-selected`).
- The existing `usePageHeader` slots are unchanged — no per-page header injection needed for poll pages.

### Route composition

```
PollsListPage
├── DataBoundary (loading/error)
├── PollList
│   ├── Section header "Open" → PollCard × N (newest first within the section)
│   ├── Section header "Scheduled" → PollCard × N
│   ├── Section header "Closed" → PollCard × N
│   └── (each section header is omitted when its group is empty)
├── EmptyState when list is empty
└── Floating CTA: top-right "New poll" button -> /polls/new

PollDetailPage
├── DataBoundary (loading/error for the poll doc)
├── DataBoundary (loading/error for the votes subcollection)
├── PollDetail (the side-by-side composition)
│   ├── Top: question, status badge, time-remaining, visibility badge
│   ├── Left column: VoterSelector + OptionTile[] + primary "Vote" button
│   ├── Right column: OptionResult[] + "X of N voted" footer
│   └── Bottom: creator-only row with "End now" button
└── (no modal needed — vote + result live on the page)

NewPollPage
├── PageHeader: "New poll" + back link to /polls
├── CreatePollForm
│   ├── Question input (1-140 chars, character count visible)
│   ├── Options repeater (2-5, add/remove rows, min 2 enforced)
│   ├── Voters repeater (no upper bound; color auto-derived from name)
│   ├── Visibility radio: Transparent / Anonymous
│   ├── Duration: start time + end time pickers (defaults: now, now + 1h)
│   └── Creator name field (required — "Your name" so we can show "Created by Alice")
└── Primary "Create poll" submit
```

### 404 behavior

An unknown `/polls/:id` renders a simple "Poll not found" EmptyState with a back-to-list link. No global 404 page change — matches how the app currently handles an unknown room id.

### Layout breakpoints

- ≥ 980px: side-by-side columns
- < 980px: stacked, vote column on top

## Components & state

### Component responsibilities

```
PollList
├── receives: polls (already sorted by createdAt desc, partitioned by status)
├── renders: 3 sections (Open, Scheduled, Closed) with section headers
│            (or fewer if a group is empty — no empty section headers)
├── empty:   "No polls yet. Create your first one to start a vote."
└── does not: subscribe to Firestore, sort, partition — that's the hook's job

PollCard
├── props: poll, voteCount?, myVote?
├── renders: question, status badge, "X of N voted", time-remaining
│            ("Ends in 12:34" or "Starts in 5m" or "Closed Mar 6")
├── click:   navigates to /polls/:id
└── presentational — no subscriptions, no state

PollDetail
├── owns:    selected optionId (local state, cleared on submit or unmount)
├── composes: VoterSelector + OptionTile[] + Vote button + OptionResult[] + ClosePollButton
├── reads:   active voter, my vote, poll status from hooks
└── disables Vote button when: status != 'open' OR no voter selected OR no option selected
    OR a vote already exists for this voter

VoterSelector
├── props: voters, activeVoterId, onChange
├── render: native <select> styled to match Direction 7 (no custom dropdown)
│          (consistent with how member-management handles the list pattern)
├── a11y:   <label>Voting as</label> + aria-describedby for the helper text
└── persists selection via useActiveVoter hook (parent passes the resolved id in)

OptionTile
├── props: option, isSelected, isDisabled, onSelect
├── render: a tappable row with a visual radio indicator
├── a11y:   role="radio" + aria-checked + tabIndex (roving tabindex pattern)
└── respects prefers-reduced-motion for the selection highlight

OptionResult
├── props: option, voteCount, totalVotes, isLeading, isAnonymous, voters
├── render: option label + count + bar (width = count/totalVotes)
│          + in transparent mode, an avatar rail of voters who picked this option
├── a11y:   <li> with aria-label="Option A, 3 votes, 60 percent"
└── the bar fill is the "one teal moment" on the surface

PollStatusBadge
├── props: status
└── render: a small pill (Open / Scheduled / Closed) with a colored dot
            (teal for Open, grey for Scheduled, ghost for Closed)

CreatePollForm
├── owns:    form state via react-hook-form (matches the existing RoomModal pattern)
├── validates: question.length 1..140, options.length 2..5 with non-empty labels,
│              voters.length >= 2, startAt < endAt, creatorName.length >= 1
├── on submit: useCreatePoll() which calls createPoll service and navigates to /polls/:id
└── does not: directly touch Firestore — goes through the hook
```

### Hooks (all subscribe, all live, all cheap to mount multiple times)

```
usePollList()
├── subscribes: collection('polls', orderBy('createdAt', 'desc'))
├── returns:    { polls, loading, error, open, scheduled, closed }
├── partitioning: derived from pollStatus() — no extra Firestore reads
└── cache:     no manual cache — Firestore's offline persistence handles it

usePoll(pollId)
├── subscribes: doc(db, 'polls', pollId)
├── returns:    { poll, loading, error }
└── null pollId: returns { poll: null, loading: false, error: null } (no read)

usePollVotes(pollId)
├── subscribes: collection(db, 'polls', pollId, 'votes', orderBy('castAt', 'asc'))
├── returns:    { votes, loading, error }
├── derived:    { voteCount, voteCountByOption, myVote(voterId), voterIds }
└── null pollId: returns empty state

useCreatePoll()
├── returns:    { createPoll(input): Promise<pollId> }
├── on success: returns the new id; caller navigates
└── on error:   throws — caller surfaces a FlashAlert

useCastVote({ pollId, voterId })
├── guards: refuses if status != 'open' OR a vote already exists for voterId
├── writes:  setDoc(votes/{voterId}, { ... })
└── returns: { cast(optionId): Promise<void>, isCasting, error }

useClosePoll({ pollId })
├── guards: refuses if poll.createdBy != activeCreator (caller passes name)
├── writes:  updateDoc(poll, { endAt: now, updatedAt: now })
└── returns: { close(): Promise<void>, isClosing }

useActiveVoter({ pollId, voters })
├── reads:   localStorage[`internal-hub/polls/${pollId}/activeVoter`]
├── writes:  same key on change
├── returns: [activeVoterId, setActiveVoter]
└── clears:  when the localStorage'd voter is no longer in the voter list
            (defensive — shouldn't happen in MVP since voter lists are immutable
             post-creation, but the hook handles it)
```

### Voter identity model

The device becomes one of the voters in the list. Pick "Voting as: Alice" from the dropdown, vote, done. The localStorage key is scoped per-poll, so a device that votes as Alice on poll A can vote as Bob on poll B. No "log in" — no auth, but the device is the actor.

Anonymous polls do NOT change the voter identity mechanic. You still pick "Voting as: Alice"; the difference is only that the result column doesn't show the voter rail per option.

### My-vote detection

`usePollVotes` exposes `myVote(voterId)`. PollDetail calls it with the active voter id. If a vote exists, the "Vote" button is replaced with a "You voted: Option B" readout (read-only) and the matching OptionTile is shown selected. Voting again is not allowed.

### Real-time story

The user does not need to refresh. Firestore pushes:
- new vote arrives → result bars re-render, "X of N voted" updates
- poll is closed by the creator → status pill flips to Closed, vote column locks
- someone creates a new poll → list re-orders, the new card slides in

`LiveRegion` (already in `shared/ui`) is used in two places:
- on `/polls/:id`, polite announcement: "Option B is now leading" — but only on actual lead changes (500ms debounced to avoid chatter when 3 people vote in 200ms)
- on `/polls`, polite announcement: "New poll: {question}"

## UX & a11y

### Voter identity

- On the poll detail page, the VoterSelector is the first interactive element below the question. Default label: "Voting as". Options come from the poll's `voters` array, in the order the creator typed them.
- The selected voter id persists in `localStorage['internal-hub/polls/{pollId}/activeVoter']`. A different device can be a different voter on the same poll.
- If the localStorage'd voter is no longer in the poll's `voters` list (defensive), the selector shows a "(unknown voter)" placeholder and the vote button stays disabled.

### Status / time-remaining copy

| State       | Pill          | Time copy                          |
| ----------- | ------------- | ---------------------------------- |
| Scheduled   | "Scheduled"   | "Starts in 12m 30s"                |
| Open        | "Open"        | "Ends in 12:34" (mm:ss for ≤1h)    |
| Open        | "Open"        | "Ends at 3:45pm" (clock for >1h)   |
| Closed      | "Closed"      | "Closed Mar 6, 2:14pm"             |

A poll created with `startAt` in the past is treated as "Open" immediately.

### Disabled states

The "Vote" button is disabled when ANY of these is true:
- `status !== 'open'`
- no voter is selected
- no option is selected
- a vote already exists for the active voter (instead, the row reads "You voted: Option B" in non-interactive text)

Disabled reasons are mirrored in a `title` attribute (no JS tooltip library).

### Close-poll affordance (creator-only)

- Shown only on `/polls/:id`, only when `status !== 'closed'`, and only when the current "creator" matches.
- Without auth, the "current creator" is whoever's name the device typed into "Your name" AND whose name is still remembered (localStorage `internal-hub/polls/lastCreator`). Honor-system but matches the rest of the app's no-auth posture.
- Low-emphasis button (text + icon, no fill). On confirm (FocusTrap modal, Esc cancels, Enter confirms), writes `endAt = now` and the status pill flips to Closed for everyone in real-time.

### New-poll form

- Question field: single-line input, 140-char counter, focused on mount.
- Options: starts with 2 empty rows; can add up to 5 ("+ Add option" button appears when < 5); can remove down to 2 (remove button hides at 2).
- Voters: same shape as options but no upper bound (the team could be 5 or 50). Each row auto-derives a color from the name (reusing `memberAvatarBackground` from `entities/member` — same hashing, so a person on the wheel and on a poll is the same color).
- Duration: two date-time inputs, defaulting to "now" and "now + 1 hour". Inline validation: end must be after start.
- Visibility: two radio cards side by side, with a one-line description of each.
- Submit: primary button, disabled until the form is valid. On success, navigates to `/polls/:newId`.

### Accessibility commitments

- WCAG AA contrast on every text and bar fill — the teal bar uses the brand teal (already AA on the surface background); grey bars use `grey[100]` over the surface (AA in light; `grey[800]` over the dark surface in dark — both verified via existing tokens).
- Every interactive control has an `aria-label` or visible label.
- Tab order on the detail page: voter selector → option 1 → option 2 → ... → "Vote" button → "End now" (if creator) → back link. Roving tabindex inside the option group (only the selected option is `tabIndex=0`; arrow keys move within the group).
- Focus trap on the confirm-close dialog (small modal — FocusTrap, Esc cancels, Enter confirms). The detail page itself is not a modal — no FocusTrap there.
- `prefers-reduced-motion`: bar fill is instant, no fade. The "new row" MotionSpan respects the existing MotionWrapper reduced-motion behavior.
- Live region announcements use `aria-live="polite"`.
- The leading option's bar has `aria-label="Leading, {count} votes, {percent} percent"`; the rest use the same shape without "Leading".
- The voter rail in transparent polls: each voter chip is a small `<li>` with `aria-label="{voterName} voted for Option B"`. The rail is `aria-hidden="true"` in anonymous polls (not just visually hidden — the count is the only thing anonymous polls expose).
- No keyboard shortcut on poll pages. (A poll is a quieter, more deliberate action than the wheel; the user clicks Vote on purpose.)

### Light/dark parity

- The teal bar uses the same brand teal in both modes (matches the wheel's wedge color).
- Grey bars are `grey[100]` in light, `grey[800]` in dark — same as the existing `Card` border + the `SideCard` background lift.
- Result count text is `text` in both modes; subtle differences only in the `grey[500]` metadata.

### Empty / loading / error states

- `/polls` empty: "No polls yet. Create your first one to start a vote." with a primary CTA inline.
- `/polls` loading: a single skeleton card (question bar + meta strip), matching the `PollCard` layout exactly (skeleton-mirrors-content pattern, same as the fortune history list).
- `/polls/:id` poll-not-found: "This poll doesn't exist or has been deleted." with a back-to-list link.
- `/polls/:id` loading: skeleton for both the vote column and the result column.
- Vote-write error: FlashAlert (existing primitive) with type="danger" and the underlying error message; the selected option stays selected so the user can retry.

## No new shared/ primitives

The existing `Card`, `DataBoundary`, `EmptyState`, `FlashAlert`, `FocusTrap`, `LiveRegion`, `MotionWrapper`, `Button`, `Input`, `Modal`, `ModalConfirm`, and `usePageHeader` cover everything. If a poll-specific visual primitive emerges (e.g. a `BarMeter` for the result bars), it lands in `features/poll/ui/` rather than `shared/`, per the precedent set by `WheelOfFortuneModern`.

## Testing

### Verification gate (unchanged)

`yarn lint && yarn build && yarn test:run` before claiming done.

### Test layout

```
src/features/poll/__tests__/
├── pollStatus.test.ts
├── usePoll.test.ts
├── usePollList.test.ts
├── usePollVotes.test.ts
├── useCastVote.test.ts
├── useCreatePoll.test.ts
├── useClosePoll.test.ts
├── useActiveVoter.test.ts
├── PollCard.test.tsx
├── PollList.test.tsx
├── PollDetail.test.tsx
└── CreatePollForm.test.tsx

src/e2e/
├── polls-create-and-vote.spec.ts
└── polls-anonymous.spec.ts

src/test/
└── polls.a11y.test.tsx
```

### Unit tests

```
pollStatus.test.ts
├── now < startAt   -> 'scheduled'
├── now == startAt  -> 'open'  (boundary: open at the instant of start)
├── startAt < now < endAt -> 'open'
├── now == endAt    -> 'closed'  (boundary: closed at the instant of end)
├── now > endAt     -> 'closed'
└── startAt > endAt -> throws (validation belongs to the form, not the model)

usePollList / usePoll / usePollVotes (live hook tests)
├── renders loading state, then the list
├── partitions correctly across the three status buckets
├── handles snapshot updates (new poll appears without a refresh)
└── tear down subscriptions cleanly

useCastVote
├── writes a vote doc with the right shape
├── refuses (returns error, does not write) when status != 'open'
├── refuses when a vote already exists for the voter
├── does not throw if the device goes offline mid-write (Firestore will retry)
└── does not write if the optionId is not in the poll's options array

useCreatePoll
├── writes a poll doc with all required fields
├── rejects an empty question
├── rejects fewer than 2 options
├── rejects fewer than 2 voters
├── rejects startAt >= endAt
└── returns the new id on success

useActiveVoter
├── reads from localStorage on mount
├── writes to localStorage on change
├── falls back gracefully when localStorage is unavailable (private mode)
└── returns null when the persisted voter is no longer in the voters list
```

### Component tests (Testing Library + `renderWithTheme`)

```
PollCard
├── renders question, status, time-remaining correctly for each status
├── navigates on click
└── is keyboard-activatable

PollList
├── shows the empty state when there are no polls
├── partitions into Open / Scheduled / Closed with section headers
└── handles a single-status case (e.g. only Open) without empty section headers

PollDetail
├── renders the question, voter selector, options, and results
├── disables the Vote button when no option is selected
├── disables the Vote button when no voter is selected
├── disables the Vote button when status is 'closed' or 'scheduled'
├── shows the read-only "You voted: X" state when a vote exists for the active voter
├── swaps the voter selector and the "You voted" state when the active voter changes
├── hides the voter rail on the result column when visibility is 'anonymous'
└── shows the End now button only for the creator and only when status != 'closed'

CreatePollForm
├── starts with 2 option rows and 1 voter row (minimums)
├── can add up to 5 options and down to 2
├── can add/remove voters freely
├── shows validation errors for: empty question, < 2 options, < 2 voters, end <= start, missing creator name
├── on valid submit, calls useCreatePoll and navigates to /polls/:newId
└── character counter updates live on the question field
```

### E2E (Playwright, in `src/e2e/`)

```
polls-create-and-vote.spec.ts
1. Navigate to /polls (empty state visible)
2. Click "New poll"
3. Fill the form: question, 3 options, 3 voters, transparent, default duration
4. Submit
5. Land on /polls/:newId
6. Pick "Voting as: Alice", pick Option B, click Vote
7. Result column shows Option B with count 1
8. Open a second browser context, "vote as Bob" for Option A
9. First context sees the result update without a refresh
10. Click "End now" (creator), confirm
11. Status pill flips to Closed for both contexts
12. Vote button is disabled in both contexts

polls-anonymous.spec.ts
1. Create an anonymous poll
2. Vote as Alice
3. Result column shows the count, but no voter rail on each option
4. The "X of N voted" footer still shows the count
```

### Accessibility tests (in `src/test/`)

- Keyboard-only walkthrough of `/polls/new` → fill every field with the keyboard → submit → land on `/polls/:id` → tab to the voter selector → arrow through options → tab to Vote → submit.
- Axe scan of `/polls` and `/polls/:id` (both modes) via the existing `axe` setup.
- Focus order snapshot test for the detail page.
- The reduced-motion variant: with `prefers-reduced-motion: reduce`, the result bar updates instantly, no fade.

### NOT tested (to keep the surface small)

- The exact teal vs grey values for bars — those are token assertions covered by the existing theme tests.
- Realtime cross-device sync beyond the 2-context Playwright test — Firestore handles it; we trust the SDK.
- Visual regression on `/polls/new` (form layout) — possible future, not in MVP.

### Test file count estimate

| Layer                          | File count | Files                                                                                          |
| ------------------------------ | ---------- | ---------------------------------------------------------------------------------------------- |
| Pure helpers                   | 1          | `pollStatus.test.ts`                                                                            |
| Live hooks                     | 3          | `usePoll.test.ts`, `usePollList.test.ts`, `usePollVotes.test.ts`                                |
| Mutation hooks                 | 3          | `useCastVote.test.ts`, `useCreatePoll.test.ts`, `useClosePoll.test.ts`                          |
| Identity hook                  | 1          | `useActiveVoter.test.ts`                                                                        |
| Component suites (RTL)         | 4          | `PollCard.test.tsx`, `PollList.test.tsx`, `PollDetail.test.tsx`, `CreatePollForm.test.tsx`     |
| E2E (Playwright)               | 2          | `polls-create-and-vote.spec.ts`, `polls-anonymous.spec.ts`                                      |
| A11y (axe + keyboard walk)     | 1          | `polls.a11y.test.ts`                                                                            |
| **Total**                      | **15**     |                                                                                                |

Comparable in scope to the fortune feature's test surface.

## Risks & open questions

1. **No-auth "creator" identity is honor-system.** A user could open a poll, switch their "Voting as" to the creator's name, and click "End now" from their own device. The app has no way to prevent this without auth. We accept this trade-off (consistent with the wheel's posture). Worth flagging in the wiki.
2. **No delete means the polls collection grows unboundedly.** A future direction may want a TTL or an explicit "archive" affordance. Not in MVP.
3. **Color hashing for voters** is reused from `entities/member` for visual consistency. If the hashing function ever changes (it shouldn't), poll voters would visually differ from room members. Worth a unit test that pins the hash function.
4. **"One moment of teal per surface" interpretation:** the leading option's bar is the teal moment on the detail page; the active nav tab's underline is the teal moment on the shell. This is intentional restraint — if the design review wants a different element to carry the teal, it's easy to swap. **Tie rule:** if two or more options are tied at the top, all tied options get the teal fill (the constraint "one teal moment" still holds because every leading option reads as the same hue — no second brand color is introduced).

## Implementation order (preview for the writing-plans step)

1. FSD scaffolding: `features/poll/`, `pages/Polls/`, route stubs, nav update
2. Firestore types + `pollStatus` pure helper + `pollStatus.test.ts`
3. Hooks: `usePollList`, `usePoll`, `usePollVotes` + their tests
4. Services: `createPoll`, `castVote`, `closePoll`
5. UI primitives: `PollCard`, `PollList`, `PollStatusBadge`, `OptionTile`, `OptionResult`
6. `PollDetail` + `VoterSelector` + `useActiveVoter`
7. `CreatePollForm` + `useCreatePoll`
8. Page composition: `PollsListPage`, `PollDetailPage`, `NewPollPage`
9. Close-poll affordance + `useClosePoll` + the confirm modal
10. E2E specs
11. A11y test pass
12. Wiki update (new module page, hot.md, log.md)
