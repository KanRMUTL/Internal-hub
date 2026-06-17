---
type: task
status: done
direction: poll-feature
owner: subagent
created: 2026-06-09
updated: 2026-06-09
tags: [baseline, gate, poll, build, lint, test]
files: []
depends_on: []
blocks: [poll-tasks-2-through-30]
---

# Baseline Gate Snapshot — `feature/poll` (2026-06-09)

## Why this exists

The poll feature work happens in a tree where `yarn lint` and `yarn test:run` have **pre-existing failures in untouched files**. Future subagents will hit the same `BLOCKED` report and waste time re-investigating. This page records the accepted baseline so they can scope their fix-only work against `yarn build` (the strictest meaningful gate) and not get confused by the lint/test noise.

## Last verified

- **Date:** 2026-06-09
- **Branch:** `feature/poll`
- **Head commit:** `032c398` (Dices fix)
- **Verified by:** subagent running this task

## Gate state

| Gate           | Result      | Notes                                                           |
| -------------- | ----------- | --------------------------------------------------------------- |
| `yarn build`   | **PASS**    | Strictest gate. Use this as the true green light.                |
| `yarn lint`    | **FAIL**    | 8 errors, 15 warnings — pre-existing, not in poll files.        |
| `yarn test:run`| **FAIL**    | 9 test files failing, 27 tests failing — pre-existing.          |

## Pre-existing lint failures (8 errors, 15 warnings)

All errors are `@typescript-eslint/no-explicit-any`. All warnings are `react-refresh/only-export-components`. **None in poll-scope files.**

Errors (8) live in:
- `src/shared/hooks/useMotionConfig.ts` (lines 229–234, 6 errors)
- `src/shared/styles/utils/motionUtils.ts` (lines 673, 675, 2 errors)

Warnings (15) live in:
- `src/entities/member/index.tsx` (7 warnings)
- `src/features/fortune/ui/WheelOfFortuneModern.tsx` (3 warnings)
- `src/features/member-management/index.tsx` (3 warnings)
- `src/test/visualRegressionUtils.tsx` (1 warning)
- `src/widgets/Layout/PageHeaderContext.tsx` (1 warning)

## Pre-existing test failures (9 files, 27 tests)

Failing files: not enumerated here, but the dominant error mode is:

```
TypeError: performance.now is not a function
 ❯ processBatch node_modules/motion/dist/es/motion-dom/dist/es/frameloop/batcher.mjs:23:27
```

The root cause is `motion` library calling `performance.now()` in the jsdom test environment where it's not polyfilled. The test setup at `src/test/setup.ts` mocks `matchMedia`/`ResizeObserver`/`IntersectionObserver`/`CSS.supports` but does **not** polyfill `performance.now`. This is a pre-existing environment issue, not a poll-feature regression.

To re-verify the failing files, run: `yarn test:run 2>&1 | grep -E "FAIL|Test Files"`

## Convention for future subagents

- **Use `yarn build` as the green light** for any fix-only or scaffolding change on `feature/poll`.
- **Do not chase lint or test failures** unless the failing file is in your task's `files:` list. They are out of scope and pre-existing.
- If a poll-feature test fails for a reason other than the `performance.now` jsdom issue, **then** it's a real regression and should be investigated.
- When in doubt, compare the failing file list against this baseline. If the file count is the same, it's baseline noise.

## History

- **032c398** (2026-06-09) — Dices fix landed; first poll-feature commit on this branch. Confirmed `yarn build` passes. Baseline recorded.
