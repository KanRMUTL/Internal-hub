# Poll Feature Redesign v2 — Design

## Context

The poll feature (committed on `feature/poll` at `70defe6`) shipped with a voters-list model: the creator types in 2+ voter names at creation, and the detail page shows a "Voting as" selector so each device can act on behalf of one voter. The redesign v2 drops that model entirely and replaces it with a leaner, more conventional design (closer to Slack/Zoom polls) plus four new dimensions: single vs multi-choice, a 4-mode visibility timeline with a "show who voted" sub-toggle, a flexible start/end timing model, and a centered form layout. The `feature/poll` branch has no production polls yet, so the v1 data model can be replaced wholesale — no migration.

**Goals (in priority order):**

1. Make polls quick to spin up — no voter list to fill in
2. Support the use cases the original spec left out (multi-choice, scheduled polls, custom end times, hidden-result polls)
3. Keep the design system consistent (Direction 7: one teal moment per surface, calm chrome, hairline borders)
4. Match the conventions established by the v1 implementation (FSD, no auth, per-device localStorage identity)

**Non-goals (YAGNI for this redesign):**

- Edit-after-create (still immutable post-creation, same as v1)
- Per-option write-in (still text-only options, same as v1)
- Weighted or ranked voting (multi-choice is a flat set, not a ranking)
- Anonymous-via-name-handle (the optional display name is the only identity surface; no separate "anonymous vote" toggle)
- A separate "End poll" trigger other than the creator-only End-now (no admin role in MVP)
- Deleting or archiving polls
- Reactions on options

## Decisions made during brainstorm

| Question | Decision |
| --- | --- |
| Voter model | **Removed entirely.** One vote per device via `localStorage['internal-hub/polls/{pollId}/hasVoted']`. Optional per-device display name in a separate localStorage key, reused across polls on that device. |
| Choice mode | **Per-poll** `singleChoice: boolean`. Two different voting UIs (radio for single, checkbox for multi). |
| Visibility timeline | **4 modes** + 1 sub-toggle: `when: 'live' | 'after-vote' | 'hidden' | 'after-close'`, `showVoters: boolean`. |
| Duration/timing | **Start + End sections**, each with 2 modes. Start: "Vote immediately" or "Schedule for [date+time]". End: "After N days + M hours" or "On [specific date+time]". |
| Layout | **Centered** (max-width 640px, `margin: 0 auto`). No background card around the form. |
| Migration | **None.** The v1 branch is unmerged; no production polls to migrate. |
| Approach | **A** — clean replacement. Approach B (additive, back-compat with v1) and C (deferred scope) rejected. |

## Architecture

### FSD layout (modified)

```
src/features/poll/
├── config/
│   ├── pollConstants.ts                          # MODIFIED: add LOCAL_STORAGE_KEYS, REMOVE VOTER-related
│   └── pollConstants.test.ts
├── model/
│   ├── pollTypes.ts                              # MODIFIED: drop PollVoter, add PollVisibility, PollTiming, PollChoiceMode
│   ├── pollStatus.ts                             # UNCHANGED
│   └── pollStatus.test.ts
├── services/
│   ├── createPoll.ts                             # MINOR: shape changes only
│   ├── createPoll.test.ts
│   ├── castVote.ts                               # MODIFIED: optionIds[] + deviceIdHash + displayName
│   ├── castVote.test.ts                          # updated to new shape
│   ├── closePoll.ts                              # UNCHANGED
│   ├── closePoll.test.ts
│   └── index.ts
├── hooks/
│   ├── usePoll.ts                                # UNCHANGED signature, returns new Poll shape
│   ├── usePoll.test.ts
│   ├── usePollList.ts                            # UNCHANGED signature
│   ├── usePollList.test.ts
│   ├── usePollVotes.ts                           # MODIFIED: myVote() no-arg, hasVoted added
│   ├── usePollVotes.test.ts
│   ├── useCreatePoll.ts                          # UNCHANGED signature, consumes new CreatePollInput
│   ├── useCreatePoll.test.ts
│   ├── useCastVote.ts                            # MODIFIED: optionIds[], singleChoice guard, hasVoted guard
│   ├── useCastVote.test.ts
│   ├── useClosePoll.ts                           # UNCHANGED signature
│   ├── useClosePoll.test.ts
│   ├── useActiveVoter.ts                         # DELETED
│   ├── useActiveVoter.test.ts                    # DELETED
│   └── index.ts                                  # updated re-exports
├── ui/
│   ├── PollStatusBadge.tsx                       # UNCHANGED
│   ├── PollStatusBadge.test.tsx
│   ├── PollCard.tsx                              # UNCHANGED
│   ├── PollCard.test.tsx
│   ├── PollList.tsx                              # UNCHANGED
│   ├── PollList.test.tsx
│   ├── OptionTile.tsx                            # UNCHANGED (single-choice radio)
│   ├── OptionCheckbox.tsx                        # NEW: multi-choice checkbox (visual sibling of OptionTile)
│   ├── OptionResult.tsx                          # MODIFIED: voter rail only when visibility.showVoters
│   ├── VoterSelector.tsx                         # DELETED
│   ├── VoterSelector.test.tsx                    # DELETED
│   ├── DisplayNameInput.tsx                      # NEW: per-device optional name input (used in detail top bar)
│   ├── ConfirmClosePollModal.tsx                 # UNCHANGED
│   ├── PollDetail.tsx                            # MODIFIED: visibility branching, multi-choice, no VoterSelector
│   ├── PollDetail.test.tsx
│   ├── CreatePollForm.tsx                        # MODIFIED: 4 visibility modes, choice type, 2 timing modes, danger Remove
│   ├── CreatePollForm.test.tsx
│   ├── ResultsEmptyState.tsx                     # NEW: the 3 soft empty states (vote-to-see / hidden / after-close)
│   └── index.ts                                  # updated re-exports
└── index.ts                                      # updated barrel

src/pages/Polls/
├── ui/
│   ├── PollsListPage.tsx                         # UNCHANGED
│   ├── PollDetailPage.tsx                        # UNCHANGED
│   ├── NewPollPage.tsx                           # MODIFIED: form wrap is now centered
│   └── index.tsx
└── index.ts

src/shared/hooks/
├── useDeviceId.ts                                # NEW
├── __tests__/useDeviceId.test.ts                 # NEW
├── useTickingNow.ts                              # UNCHANGED (from prior fix)
└── index.ts                                      # updated

src/e2e/
├── polls-create-and-vote.spec.ts                 # MODIFIED: drop voter-list fill, use device identity
└── polls-anonymous.spec.ts                       # renamed to polls-hidden.spec.ts (visibility='hidden' is the new equivalent)

src/test/
└── polls.a11y.test.tsx                           # MODIFIED: keyboard walk for the new form

wiki/modules/poll.md                              # MODIFIED: v2 in header, link to v1 design
```

### Data model

```ts
// src/features/poll/model/pollTypes.ts

export type PollChoiceMode = 'single' | 'multi'

export type PollVisibilityWhen = 'live' | 'after-vote' | 'hidden' | 'after-close'

export interface PollVisibility {
  when: PollVisibilityWhen
  showVoters: boolean   // sub-toggle; only meaningful when results are shown
}

export type PollStartMode = 'immediate' | 'scheduled'
export type PollEndMode = 'duration' | 'specific'

export interface PollTiming {
  startMode: PollStartMode
  startAt: string           // ISO; for 'immediate' this is the actual creation time
  endMode: PollEndMode
  durationDays: number      // 0..30
  durationHours: number     // 0..23
  endAt: string             // ISO; computed from start + duration, or user-picked
}

export interface Poll {
  id: string
  question: string
  options: PollOption[]              // unchanged shape
  singleChoice: boolean              // NEW
  visibility: PollVisibility         // NEW (replaces 'visibility: PollVisibility' enum)
  timing: PollTiming                 // NEW (replaces 'durationHours' etc.)
  createdBy: string                  // creator's display name (set on creation, never changes)
  createdAt: string
  updatedAt: string
}

export interface PollOption {
  id: string
  label: string
}

// PollVote no longer has voterId/voterName; has optionIds[] + displayName
export interface PollVote {
  id: string                         // doc id = deviceIdHash
  optionIds: string[]                // 1 element for singleChoice, 1+ for multi
  displayName: string | null         // optional, from per-device localStorage
  castAt: string
}

export interface CreatePollInput {
  question: string
  options: PollOption[]
  singleChoice: boolean
  visibility: PollVisibility
  timing: PollTiming
  createdBy: string
}
```

**Firestore paths (unchanged):**
- `polls/{pollId}` for the poll doc
- `polls/{pollId}/votes/{deviceIdHash}` for votes — one doc per device, re-votes overwrite (the correct UX for a one-vote-per-device model with changeable selections)

**LocalStorage keys:**
- `internal-hub/deviceId` — UUID, set on first use, never changes. Used as the basis for `deviceIdHash`.
- `internal-hub/polls/{pollId}/hasVoted` — `'1'` after the device votes. Cleared if the device un-votes (no MVP path for this).
- `internal-hub/polls/displayName` — optional per-device display name. Pre-filled in the top status row, edits persist, reused across all polls.

**`deviceIdHash` derivation:** `btoa(deviceId).slice(0, 24)` (short base64-encoded hash for prettier Firestore doc ids; still 24 chars which is well under the 1500-byte limit).

## Services

```ts
// src/features/poll/services/castVote.ts (new shape)

interface CastVoteArgs {
  pollId: string
  deviceIdHash: string       // renamed from voterId
  optionIds: string[]         // renamed from optionId (now an array)
  displayName: string | null
}

export const castVote = async ({ pollId, deviceIdHash, optionIds, displayName }: CastVoteArgs): Promise<void> => {
  const votesCol = collection(db, POLL_COLLECTION, pollId, POLL_VOTES_COLLECTION)
  const voteRef = doc(votesCol, deviceIdHash)
  const vote: Omit<PollVote, 'id'> = {
    optionIds,
    displayName,
    castAt: new Date().toISOString(),
  }
  await setDoc(voteRef, vote)  // re-vote overwrites (correct UX)
}
```

`createPoll.ts` and `closePoll.ts` are unchanged in code shape; they consume the new types.

## Hooks

| Hook | Status | Signature |
| --- | --- | --- |
| `usePoll` | unchanged | `(pollId) → { poll, loading, error }` |
| `usePollList` | unchanged | `() → { polls, loading, error, retry, retryCount, partition }` |
| `usePollVotes` | **modified** | `(pollId) → { votes, loading, error, voteCount, voteCountByOption, myVote, hasVoted, deviceHashes }` — `myVote` is now no-arg; `hasVoted` is derived |
| `useCreatePoll` | unchanged | `() → { createPoll, isCreating, error }` |
| `useCastVote` | **modified** | `({ pollId, status, hasVoted, singleChoice, displayName }) → { cast, isCasting, error }` — `cast(optionIds[])` |
| `useClosePoll` | unchanged | `({ pollId, createdBy, activeCreator }) → { close, isClosing, error }` |
| `useActiveVoter` | **deleted** | — |
| `useDeviceId` (shared) | **new** | `() → string` |

`useCastVote` guards:
- `status !== 'open'` → refuse with "Poll is {status} and not open for voting"
- `hasVoted === true` → refuse with "You have already voted" (re-vote is allowed by the service but blocked here to enforce "one vote per device per poll" at the UX level — the service can be called directly to overwrite; we lock at the hook layer)
- For singleChoice: `optionIds.length !== 1` → refuse
- For multiChoice: `optionIds.length === 0` → refuse

Re-vote UX: the "Change vote" affordance (post-vote) re-calls `cast()` with the new selection. The hook's `hasVoted` guard makes this fail; the fix is to allow re-vote in the post-vote state by exposing a `reCast` variant or by checking `myVote !== undefined` (allow re-vote) vs `!hasVoted` (block first vote). Simpler: **drop the `hasVoted` guard from the hook**; the doc overwrite is idempotent, and the UI surfaces "You voted: X" + "Change vote" affordance. First-vote and re-vote use the same `cast` path. (Decision noted here: the spec's earlier draft had the guard, but it's an anti-UX for changeable votes.)

## Components

### `CreatePollForm.tsx` (modified)

Sectioned, top-to-bottom, single column, centered. Field order:

1. **Question** — Input, 1-140 chars, char counter, focused on mount.
2. **Choice type** — two radio cards (Single / Multi). Default: single.
3. **Options** — repeater 2-5. **Remove** uses `$variant="danger"`. `+ Add option` (secondary) disables at 5.
4. **Visibility** — 4 radio cards stacked vertically, each with title + 1-line description. Default: `live`. Below: `[x] Show who voted` sub-checkbox, **disabled when `when === 'hidden'`** with a tooltip explaining why.
5. **Voting window** — bordered card with two sub-sections (Start, End), each with 2 radios. The date+time pickers and days/hours inputs appear inline when their radio is selected. Default: Vote immediately + After 1 day 0 hours.
6. **Your name** — required, the creator's display name.
7. **Submit** — primary button, `$loading` state.

Validation:
- Question: 1-140 chars (trimmed)
- Options: 2-5 non-empty labels (trimmed)
- All 4 visibility radios valid; showVoters defaults to true
- Timing: endAt > max(startAt, now + 5 min)
- createdBy: 1+ chars (trimmed)

On submit, derives `startAt`/`endAt` ISO strings from the timing inputs, navigates to `/polls/:id`.

### `PollDetail.tsx` (modified)

Same shell. Major changes inside.

- **Top status row**: status badge, optional `DisplayNameInput` (compact, pre-filled from localStorage).
- **Left column (vote)**: single-choice → `OptionTile` (radio); multi-choice → `OptionCheckbox` (checkbox). Vote button label: "Vote" / "Vote for 3" / "Voting…". After voting: "Change vote". Below button: "You voted: A" or "You voted: A, B, C" readout.
- **Right column (results)** — visibility-branched:
  - `live` → always show full results
  - `after-vote` + `!hasVoted` → "Vote to see results" empty state
  - `after-vote` + `hasVoted` → full results
  - `hidden` → "Results are hidden" empty state, always
  - `after-close` + `status === 'open'` → "Results will appear when the poll closes" empty state
  - `after-close` + `status === 'closed'` → full results
- **Footer "X of N voted"**: shown only when results are visible.
- **Voter rail** (per-option avatar list in `OptionResult`): shown only when results are visible AND `showVoters === true`.
- **End-now**: unchanged.

### `OptionCheckbox.tsx` (new)

Visual sibling of `OptionTile`. Same dimensions, same border / hover / focus styling, but the leading indicator is a square checkbox (filled when checked). Renders as a `<label>` wrapping an `<input type="checkbox">` (so keyboard + screen reader interaction is native — no `role="checkbox"` needed). This avoids the roving-tabindex complexity of `OptionTile`.

### `ResultsEmptyState.tsx` (new)

Three named variants, picked by `PollDetail` based on the visibility + state matrix above. Each is a centered soft card: small icon (or just text), short copy, no action button. Renders `role="status"`.

### `DisplayNameInput.tsx` (new)

A small styled input with placeholder "Display name (optional)". Persists on change to `localStorage['internal-hub/polls/displayName']`. Pre-fills from localStorage on mount. Used in the detail page's top status row.

## UX flow

### Create flow (CreatePollForm → PollDetail)
1. User lands on `/polls/new` → form centered, Question focused.
2. User fills: question, picks choice type, fills options (Remove is danger style), picks visibility, picks start + end, enters their name.
3. User clicks "Create poll" → service writes → navigate to `/polls/:id`.
4. Detail page loads with new shape: no "Voting as" selector, status row has display name input, vote column shows single/multi UI per the choice type.

### Vote flow
1. User picks option(s) (single: one radio; multi: N checkboxes).
2. Optionally types a display name in the top bar.
3. Clicks "Vote" (or "Vote for 3").
4. `useCastVote.cast(optionIds)` writes the doc keyed by `deviceIdHash`.
5. UI updates: Vote button → "Change vote" (disabled until user picks new options), "You voted: X" readout, results column shows the visibility-determined state (after-vote triggers the reveal if applicable).

### Re-vote flow
1. User clicks "Change vote" (after a previous vote).
2. UI clears the local selection; user picks new option(s).
3. Clicks "Vote" / "Vote for 3" again.
4. `useCastVote.cast(optionIds)` overwrites the existing doc (same doc id = `deviceIdHash`). The vote count and the "X of N voted" footer stay the same (same voter, different selection).
5. Live region announces "Vote updated" (or "Vote recorded" for first vote).

### End-now flow
Unchanged from v1.

## Routes & navigation

No changes to routes, nav, or page shells. `NewPollPage` swaps its inner form for the new centered layout.

## A11y

- All new radios use `role="radiogroup"` with `aria-labelledby` pointing to the section label.
- Multi-choice option list uses `role="group"` with `aria-label="Poll options (multi-choice)"`.
- "Show who voted" sub-checkbox has a tooltip + `aria-describedby` when disabled.
- Empty-state results cards have `role="status"` so they're announced by screen readers.
- Live region for vote announcement: "Vote recorded" / "Vote recorded for 3 options" / "Vote updated".
- All new date/time pickers use `<input type="datetime-local">` (native a11y on most platforms).
- `prefers-reduced-motion` respected on result bar transitions.
- Keyboard: focus order is Question → Choice type → Options → Visibility → Show-who-voted → Start → End → Your name → Submit. Roving tabindex inside radio groups (single-choice option list, visibility, voting window sections).

## Testing

| Layer | File count | Files |
| --- | --- | --- |
| Pure helpers | 1 | `voteCountByOption.test.ts` (new) |
| Live hooks | 3 | `usePoll`, `usePollList`, `usePollVotes` (updated) |
| Mutation hooks | 3 | `useCreatePoll`, `useCastVote` (updated), `useClosePoll` |
| Device hook | 1 | `useDeviceId.test.ts` (new, in `shared/hooks/__tests__/`) |
| Component suites | 4 | `PollCard`, `PollList`, `PollDetail` (updated), `CreatePollForm` (updated) |
| E2E (Playwright) | 2 | `polls-create-and-vote.spec.ts` (updated), `polls-hidden.spec.ts` (renamed from `polls-anonymous`) |
| A11y | 1 | `polls.a11y.test.tsx` (updated) |
| **Total** | **15** | (unchanged count; new: `voteCountByOption` + `useDeviceId`; deleted: `useActiveVoter`) |

Plus the new `OptionCheckbox.test.tsx` and `ResultsEmptyState.test.tsx` as small focused suites (counts above don't include these — they're 5-10 lines each).

## Migration & rollback

- **Forward**: deploy is branch-replace. v2 replaces v1 wholesale on `feature/poll`. No Firestore migration needed (no production data).
- **Backward (within v1)**: the 5 E2E tests on the v1 branch will fail on master since they test v1 shape. Update them in the v2 PR.
- **Rollback**: `git revert` the v2 merge commit. v1 polls on Firestore will render in v1 (since v1's PollDetail reads `voters` and `visibility: PollVisibility`); the rolled-back code handles the v1 shape. (But again, no production data exists.)

## Risks

1. **`useDeviceId` reliability across browsers** — Safari private mode and some embedded webviews block localStorage. The hook falls back to sessionStorage and finally to a per-tab in-memory UUID. Votes are still keyed by the device hash; if the user navigates away and back in the same session, they get the same hash. Different session = different hash = no carry-over. Acceptable for MVP.
2. **Display name privacy** — the optional name is stored in localStorage and sent to Firestore on every vote. If the user types their real name on a shared device, the next user sees it pre-filled. Acceptable for MVP (it's labeled optional, has a clear helper). A future "lock display name" toggle could solve this.
3. **Result count semantics in multi-choice** — a voter who picks 3 options contributes 1 to each option's count, not 1/3. This is the most common multi-choice tallying convention (matches Google Forms, Typeform). Documented in the spec.
4. **"Show who voted" disabled state UX** — the checkbox is disabled when `when === 'hidden'`. Some users may not understand why. The tooltip + `aria-describedby` text explain it. If users complain in QA, the alternative is to hide the checkbox entirely (but that hides the relationship between the two controls).
5. **The new form is a big visual change** — QA should screenshot-compare the new `/polls/new` page against the v1 design (`.raw/poll-XX-*.png` screenshots from the prior session) to confirm the visual direction matches expectations.

## Implementation order (preview for the writing-plans step)

1. **Data model + types** (Task 1): rewrite `pollTypes.ts`, add `PollVisibility`/`PollTiming` enums, update `CreatePollInput`. Update `pollConstants.ts` with the new localStorage keys. (No test changes yet.)
2. **Shared `useDeviceId` hook** (Task 2): new `src/shared/hooks/useDeviceId.ts` + 3-test unit suite.
3. **Services** (Task 3): rewrite `castVote.ts` for the new args shape; update `createPoll.test.ts` and `castVote.test.ts` for the new types (no behavior change in `createPoll.ts` itself).
4. **Hooks layer** (Tasks 4-7): modify `usePollVotes`, `useCastVote`, `useCreatePoll`, `useClosePoll` for the new shapes. Delete `useActiveVoter` and its test. Update `usePollVotes.test.ts`, `useCastVote.test.ts`. Update the hooks barrel.
5. **New UI primitives** (Task 8): `OptionCheckbox.tsx`, `ResultsEmptyState.tsx`, `DisplayNameInput.tsx` + tests. Delete `VoterSelector.tsx` and its test.
6. **Modified UI components** (Tasks 9-10): `PollDetail.tsx` (visibility branching, multi-choice, no voter selector, `DisplayNameInput` integration), `CreatePollForm.tsx` (new field set, danger Remove). Update `OptionResult.tsx` to gate the voter rail on `showVoters`.
7. **Pages** (Task 11): `NewPollPage.tsx` form centering, no other page changes.
8. **E2E + a11y** (Task 12): update `polls-create-and-vote.spec.ts`, rename + update `polls-hidden.spec.ts`, update `polls.a11y.test.tsx`.
9. **Wiki** (Task 13): update `wiki/modules/poll.md` to reflect v2.
10. **Manual QA pass** (Task 14): Chrome DevTools MCP exploratory test of the new flows. Capture screenshots in `.raw/`.

## Self-Review (after writing the spec)

- **Spec coverage:** all 6 user-requested changes (1.1 voters removed, 1.2 danger Remove, 1.3 single/multi, 1.4 4-mode visibility, 1.5 flexible duration, 1.6 center) are addressed. The 1.5 flexibility is split into Start (immediate/scheduled) and End (days+hours/specific date), both covered.
- **Internal consistency:** the `useCastVote` re-vote decision (drop the hasVoted guard) is consistent with the "Change vote" affordance and the idempotent Firestore write. The `deviceIdHash` derivation is consistent across `useCastVote` and `castVote`. The new localStorage keys don't conflict with the old ones (`activeVoter` is gone, `hasVoted` is a different name).
- **Scope check:** this is one feature (the poll) with internal restructuring, not multiple subsystems. Decomposition not needed.
- **Ambiguity:** "Sub optional" in the user's visibility spec is interpreted as a single boolean `showVoters` applicable to all 4 modes. "After close" + `showVoters: true` = show voter names in the post-close results. "After close" + `showVoters: false` = only show counts. The "Hidden" mode disables `showVoters` (no results means no names visible, but the toggle is greyed-out rather than auto-true — gives the creator explicit control when they switch back to another mode).
