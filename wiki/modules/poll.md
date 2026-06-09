---
type: module
path: 'src/features/poll/'
status: active
language: typescript
purpose: 'Top-level decision polls (2-5 text options, single-choice vote, per-poll voter list, time window).'
maintainer: ''
last_updated: 2026-06-09
linked_issues: []
depends_on:
  - '[[Dependency: Firebase]]'
  - '[[Module: member-management]]'
  - '[[Module: room-management]]'
  - '[[Dependency: shared/ui]]'
used_by:
  - '[[Page: Polls List]]'
  - '[[Page: Poll Detail]]'
  - '[[Page: New Poll]]'
tags: [module, peer-feature]
created: 2026-06-09
updated: 2026-06-09
---

# Module: poll

Top-level decision polls. Peer to the rooms feature in the app shell, with its own routes (`/polls`, `/polls/:id`, `/polls/new`) and its own nav tab.

## Public API

- **Hooks:** `usePoll`, `usePollList`, `usePollVotes`, `useCreatePoll`, `useCastVote`, `useClosePoll`, `useActiveVoter`, `LAST_CREATOR_KEY`
- **Services:** `createPoll`, `castVote`, `closePoll`
- **UI:** `PollStatusBadge`, `PollCard`, `PollList`, `OptionTile`, `OptionResult`, `VoterSelector`, `PollDetail`, `CreatePollForm`, `ConfirmClosePollModal`
- **Model:** `Poll`, `PollOption`, `PollVoter`, `PollVote`, `PollStatus`, `PollVisibility`, `CreatePollInput`, `pollStatus()`

## Data model

Top-level `polls/{pollId}` collection. `polls/{pollId}/votes/{voterId}` subcollection for one-doc-per-voter writes (avoids concurrent-write races on an embedded map). Status derived purely from `startAt` / `endAt` (`scheduled` | `open` | `closed`).

## Conventions

- **No auth.** "Creator" identity is honor-system — the device's `lastCreator` localStorage value must match `poll.createdBy` to End-now.
- **No edit-after-create.** Question, options, voters, and window are all immutable post-creation (matches the room model).
- **No delete.** Closed polls live in Firestore forever (matches the room model).
- **Per-device voter identity.** `localStorage['internal-hub/polls/{pollId}/activeVoter']` scopes the "Voting as" selection per poll. A device can be Alice on poll A and Bob on poll B.
- **Voter colors** are derived from `memberAvatarBackground()` (same hashing as room members) so the same person is the same color across surfaces.

## Ties & "one teal moment"

The leading option's bar is the teal moment on the detail page. Tied leaders all get the teal fill (every leader shares the same hue — no second brand color introduced).

## Related

- [[Module: fortune]] — sibling feature (wheel of fortune for picking members at random)
- [[Module: room-management]] — sibling feature (rooms CRUD)
- [[Module: member-management]] — reuses `MemberChipModern` and `memberAvatarBackground`
- Spec: `docs/superpowers/specs/2026-06-08-poll-design.md`
- Plan: `docs/superpowers/plans/2026-06-08-poll.md`
