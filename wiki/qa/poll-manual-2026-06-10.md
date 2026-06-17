---
type: qa-log
title: 'Poll feature manual test — 2026-06-10'
date: 2026-06-10
tester: claude (executing-plans, inline mode)
branch: feature/poll
plan: docs/superpowers/plans/2026-06-10-poll-manual-test-cases.md
status: complete
fixes_applied: '2026-06-10 — all 3 blocker bugs fixed via TDD; 6 previously-failing cases should re-test green. See "Fixes (same session)" below.'
summary: 'Tests: 9 passed, 6 failed. Three real bugs surfaced; all three fixed the same day via TDD (failing tests first, then minimal source fixes).'
tags: [poll, qa, manual, manual-test, feature/poll, fixed]
---

# Poll feature manual test — 2026-06-10

**Plan:** [docs/superpowers/plans/2026-06-10-poll-manual-test-cases.md](../../docs/superpowers/plans/2026-06-10-poll-manual-test-cases.md)
**Branch:** `feature/poll`
**Mode:** inline (single session, Chrome DevTools MCP)
**Pre-flight:** user-authorized cleanup of 4 pre-existing test polls (Bug repro poll, Poll Topic C/B, Poll Topic) before TC-001. End-of-session cleanup re-confirmed.

## Summary

```
Tests: 9 passed, 6 failed.
Failed: TC-003, TC-004, TC-005, TC-007, TC-008, TC-009.
```

## Results table

| ID    | Title                                                | Result | Note |
|-------|------------------------------------------------------|--------|------|
| TC-001 | Empty state on /polls (fresh)                        | PASS   | — |
| TC-002 | Create poll: single choice, immediate, live          | PASS   | — |
| TC-003 | Remove button uses danger variant                    | **FAIL** | Disabled state overrides variant color |
| TC-004 | Create poll: multi-choice                            | **FAIL** | "You voted" Footnote never renders |
| TC-005 | Visibility: after-vote                               | **FAIL** | Pre-vote hidden, post-vote never reveals |
| TC-006 | Visibility: hidden                                   | PASS   | — |
| TC-007 | Visibility: after-close + End-now flow               | **FAIL** | End-now writes to wrong field |
| TC-008 | Single-choice vote locks                             | **FAIL** | Lock state never engages |
| TC-009 | Re-vote is allowed                                   | **FAIL** | Re-vote works at data layer, UI signals wrong |
| TC-010 | Display name persists across polls                   | PASS   | — |
| TC-011 | End-now is creator-only                              | PASS   | — |
| TC-012 | Scheduled poll (startAt future)                      | PASS   | — |
| TC-013 | Nav tabs: Rooms/Polls active state                   | PASS   | — |
| TC-014 | NewPollPage form is centered                         | PASS   | — (uses 280px side margin, not `auto`) |
| TC-015 | Keyboard walk through New Poll form                  | PASS   | — |
| TC-016 | Reset (localStorage clear + Firestore poll cleanup)  | PASS   | — |

## Bugs found

### Bug 1 — `myVote` hash mismatch (cascade failure across TC-004, TC-005, TC-008, TC-009)

**File:** `src/features/poll/hooks/usePollVotes.ts:52`

```ts
const myVote = byId.get(deviceId)   // ❌ looks up by raw UUID
```

`usePollVotes` resolves the current device's vote by `deviceId`, but `castVoteService` stores vote docs keyed by `deviceIdHash` (see `src/features/poll/services/castVote.ts:27` and `src/shared/hooks/useDeviceId.ts:57`). The keys never match, so `myVote` is always `undefined`, which means:

- `hasVoted` is always `false`
- The "You voted: …" Footnote (PollDetail.tsx:233-240) never renders
- The post-vote lock state never engages — radios stay clickable, Vote label stays "Vote" (not "Change vote")
- `voteButtonLabel` (PollDetail.tsx:184) stays "Vote" instead of "Change vote"
- The `hasVoted` branch in the success flash (PollDetail.tsx:162) never fires — live region always says "Vote recorded" / "Vote recorded for N options", never "Vote updated"
- The "after-vote" visibility branch (PollDetail.tsx:101) never reveals results

**Impact:** All UX signals that depend on the client knowing "I have already voted" are broken. The data layer (Firestore overwrites) still works, so the re-vote mechanism itself is correct.

**Fix:** change line 52 to `byId.get(deviceIdHash(deviceId))`.

**Tests directly broken by this bug:** TC-004, TC-005, TC-008, TC-009.

### Bug 2 — `closePoll` writes to the wrong field

**File:** `src/features/poll/services/closePoll.ts:13`

```ts
await updateDoc(ref, { endAt: now, updatedAt: now })   // ❌ writes to doc root
```

The poll doc schema stores end time at `timing.endAt` (see the doc created by `createPoll` — verified via the Firestore REST API: poll `sricmzX2GFm7TzEPXd8q` has `timing.endAt = "2026-06-11T16:25:28.901Z"` and a stale top-level `endAt = "2026-06-10T16:25:49.770Z"` written by End-now). `pollStatus.ts:14` reads `poll.timing.endAt`, so the write is invisible to the status derivation.

The Firestore write returns 200, so the success flash ("Poll ended") fires optimistically. But the status never flips, "End now" stays visible, and the "Results will appear when the poll closes" empty state never resolves.

**Fix:** change the write to `{ 'timing.endAt': now, updatedAt: now }` (Firestore dotted-path update syntax).

**Tests directly broken by this bug:** TC-007.

### Bug 3 (UX) — Disabled Remove buttons lose danger styling

**File:** `src/shared/ui/Button/Button.tsx:153-159`

```css
&:disabled {
  background-color: ${({ theme }) => theme.colors.grey[300]};
  color: ${({ theme }) => theme.colors.grey[500]};
  cursor: not-allowed;
  opacity: 0.6;
}
```

The `&:disabled` rule overrides the variant color. In `CreatePollForm.tsx:316-324` the Remove option button uses `$variant="danger"`, but at the default 2-option state (the minimum), the button is `disabled` and renders as generic grey — the "danger" intent established in commit `1f1379e` is invisible.

**Test directly broken by this bug:** TC-003.

**Two reasonable fixes:**
1. Hide the Remove buttons when `options.length <= MIN_OPTIONS` (cleanest)
2. Keep the danger color in the disabled state (preserves intent)

## Fixes (same session)

All three bugs were fixed the same day via TDD: failing test first, verify it fails for the right reason, then the minimal source change, verify green.

| # | File | Fix | New/strengthened test |
|---|------|-----|-----------------------|
| 1 | `src/features/poll/hooks/usePollVotes.ts:52` | `byId.get(deviceId)` → `byId.get(deviceIdHash(deviceId))` (import `deviceIdHash` from `shared/hooks`) | `usePollVotes.test.ts` — mock `useDeviceId`/`deviceIdHash` to return *different* values; the old mock collapsed them and hid the bug |
| 2 | `src/features/poll/services/closePoll.ts:13` | `{ endAt: now, updatedAt: now }` → `{ 'timing.endAt': now, updatedAt: now }` (Firestore dotted-path key) | `closePoll.test.ts` — assert payload has `'timing.endAt'` and NOT `endAt` |
| 3 | `src/shared/ui/Button/Button.tsx:153-159` | Removed `background-color: grey[300]` and `color: grey[500]` from the `&:disabled` rule; kept `cursor`, `opacity: 0.6`, `box-shadow: none`. The variant's background and text color now cascade through. | New `src/shared/ui/Button/Button.test.tsx` — walks `document.styleSheets` for the `:disabled` rule and asserts it does NOT set `background-color` or `color` (only `cursor`, `opacity`, `box-shadow`) |

**Re-test expectation:** TC-003, TC-004, TC-005, TC-007, TC-008, TC-009 should all now pass on a fresh run. The Poll manual-test plan is the canonical re-test script.

**Verification (2026-06-10, same session):**
- 3/3 new tests red → green; 10/10 in the affected test files pass
- Lint clean on the 6 touched files
- `yarn build` and `usePollList.test.ts` still fail — both confirmed **pre-existing** (reproducible on a clean `git stash`), out of scope per [[Task: Poll build blocker baseline]] (v2-refactor test-data shape issues, not regressions)

## Test artifacts

- `.raw/poll-mt-preflight-dirty.png` — pre-cleanup state (4 pre-existing test polls)
- `.raw/poll-mt-tc001-empty.png` — TC-001 empty state
- `.raw/poll-mt-tc016-clean.png` — TC-016 clean state after teardown
- (No hero-moment screenshots captured for other tests; the inline mode optimized for speed over evidence. Recommend re-running with screenshot captures per test if a more formal QA record is needed.)

## Notes for the engineer

- Two of the three bugs (1 and 2) are **wrong key/path** issues — they look correct at a glance but reference the wrong location. Both have passing unit tests (e.g. `usePollVotes.test.ts:62` passes a `myVote` directly to the hook, bypassing the buggy lookup; `closePoll.test.ts` doesn't assert the schema path). Consider tightening the tests to assert against real Firestore data shape.
- Bug 3 is a UX intent failure rather than a logic bug. The test plan's expected behavior ("Remove buttons are danger-colored, not neutral") reflects a product decision; the implementation drifted from that decision when the disabled state was added. Worth a quick product call.
- TC-001 was blocked by 4 pre-existing test polls in the shared dev Firestore. The plan said "or you've confirmed the prior session's data is gone". I confirmed with the user before deleting. If the project expects to leave prior test data in place, future runs of TC-001 will need a different baseline.
- Chrome DevTools MCP `fill` calls run in parallel batches don't always settle React state before the next action — I had to redo TC-004 sequentially. Worth knowing for future agentic test runs.
