# UX/UI Consistency Audit & Reusable-Unit Component Roadmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a wiki-grade audit document at `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` and a real ADR-006 at `wiki/decisions/006-presentational-components-own-no-visual-containers.md`, plus update `wiki/hot.md` and `wiki/log.md` to reflect the new findings.

**Architecture:** The deliverable is documentation, not code. The "tasks" are research and writing tasks; "verification" replaces unit tests. The plan executes top-to-bottom: read context → confirm audit data → write the spec sections in order → self-review → commit → update wiki → create ADR-006.

**Tech Stack:** Markdown, git, existing project wiki conventions (frontmatter, wikilinks, "newest at top" log rule).

**Spec location:** `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` (already drafted as part of the brainstorming flow; this plan *finalizes* it — see Task 7).

---

## Task 0: Verify environment

**Files:** none (read-only)

- [ ] **Step 1: Confirm git status is clean for the working tree**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git status --porcelain`

Expected: only the existing modified files listed in the session-start git status (the poll-v2 work, `Button.tsx`, `AGENTS.md`, etc.) and the new untracked files (`src/shared/ui/Button/Button.test.tsx`, `wiki/qa/poll-manual-2026-06-10.md`, `wiki/tasks/poll-build-blocker-baseline.md`). The spec file we wrote in brainstorming (`docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`) should also be present.

If there are unexpected uncommitted changes, **stop and ask the user** before proceeding.

- [ ] **Step 2: Confirm the spec file exists**

Run: `ls -la /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`

Expected: file exists, size > 15 KB, last modified today.

If the file is missing, **stop and re-invoke the brainstorming skill** — the spec must exist before the plan runs.

- [ ] **Step 3: Confirm the wiki state**

Run: `ls /Users/sandbox1/Workspace/personal/Internal-hub/wiki/decisions/`

Expected: a `001-direction-7-design.md`, `002-fsd-architecture.md`, `004-motion-wrapper-consolidation.md`, and `005-modern-path-replaces-legacy-ui.md`. The numbering skips 003 (no file); the presentational-components-own-no-visual-containers decision is the next slot, so Task 9 will create `006-*.md` — **no `006-*.md` exists yet**.

---

## Task 1: Re-read the spec draft end-to-end

**Files:** Read `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` (no edits yet).

- [ ] **Step 1: Read the spec draft**

Run: `cat /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md | head -200`

Expected: §1 Executive Summary through §3.5 Pill / status badge. Confirm the 5 highest-leverage gaps in the executive summary match the 5 P0 findings in §3 (Card surface, Avatar, IconButton, Focus ring mixin, ADR-006 ratification).

- [ ] **Step 2: Read the rest of the spec**

Run: `cat /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md | tail -200`

Expected: §3.6 through §8 Changelog. Confirm §4 has exactly 14 rows, §5 has exactly 22 task rows, all F- and T- IDs are referenced consistently.

- [ ] **Step 3: Note any drift between the spec and the codebase**

If the spec references any `file:line` citation that no longer exists (e.g. the spec was written against a stale snapshot), list each drift. The expected drift, if any, is minor — the working tree has not changed for these files since the brainstorm. If major drift is found, **stop and re-run the audit grep** (Task 2) before continuing.

---

## Task 2: Re-run the audit grep commands

**Files:** none (read-only). The grep commands in this task are the source of truth for the file:line citations in the spec.

- [ ] **Step 1: Avatar pattern (border-radius: 50%)**

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -cE "border-radius:\s*50%" 2>/dev/null | grep -v ":0$"
```

Expected: matches the 8-file + 14-copy tally in §3.2. If a file was added or removed, update §3.2's occurrences list inline.

- [ ] **Step 2: Pill pattern (border-radius: 999px)**

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "border-radius:\s*999px" 2>/dev/null
```

Expected: `PollsListPage.tsx`, `OptionResult.tsx`, `PollStatusBadge.tsx`. Matches §3.5.

- [ ] **Step 3: Card surface pattern (1px solid + theme.colors)**

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "border:\s*1px\s*solid\s*\\\$" 2>/dev/null
```

Expected: 15 files. Matches §3.1's occurrence list.

- [ ] **Step 4: Focus-visible rule**

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "&:focus-visible" 2>/dev/null
```

Expected: 12 files. Matches §3.4.

- [ ] **Step 5: Tabular nums / font-variant-numeric**

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "tabular-nums|font-variant-numeric" 2>/dev/null
```

Expected: 7 files. Matches §3.8.

- [ ] **Step 6: lucide-react icon usage and size tally**

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "lucide-react" 2>/dev/null
```

Expected: 9 files. Then:

```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "lucide-react" 2>/dev/null | \
  xargs -I {} grep -oE "size=\{[0-9]+\}" {} 2>/dev/null | sort | uniq -c | sort -rn
```

Expected: 11 distinct sizes. Matches §3.7.

- [ ] **Step 7: Inlined px padding / font-size**

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "padding:\s*['\"]?\d+px" 2>/dev/null
```

Expected: 5 files. Matches §3.6.

Run:
```bash
find /Users/sandbox1/Workspace/personal/Internal-hub/src -name '*.tsx' -not -path '*test*' -not -path '*__tests__*' | \
  xargs grep -lE "font-size:\s*['\"]?\d+px" 2>/dev/null
```

Expected: 4 files. Matches §3.6.

- [ ] **Step 8: If any tally differs from the spec, edit the spec inline**

For any discrepancy, edit the relevant §3 subsection to match the new tally. Add a note in the §8 Changelog (as a second line) — "2026-06-10 v1.1: occurrence tally refreshed; see commit message for drift."

---

## Task 3: Add §3.5 ADR-006 cross-reference to the spec

**Files:** Modify `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` — add one paragraph after §3.1's "Alignment with ADR-006" subheading.

- [ ] **Step 1: Append a "Principle" paragraph to §3.1**

The current text ends with "**Alignment with ADR-006.** This is the ADR-006 work. Until ADR-006 is promoted from 'recommended draft' to a real ADR-006, the work is on shaky ground."

Add the following paragraph immediately after that line (still inside §3.1):

```markdown
**Principle (full text, to be ratified as ADR-006 in Task 9).** *Presentational components own no visual containers. Feature/ui components render content only; the page/widget layer (via `SideCard`, `HeroCard`, or the unified `Card` primitive in `shared/ui`) is the single source of card visuals (border, background, border-radius, padding). This avoids nested-card anti-patterns and width-overflow under the project's default `box-sizing: content-box`.*
```

Save the file.

- [ ] **Step 2: Verify the addition**

Run: `grep -n "Principle (full text" /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`

Expected: one match, on a line after the "Alignment with ADR-006" line.

---

## Task 4: Self-review the spec

**Files:** Read-only review of `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`.

- [ ] **Step 1: Placeholder scan**

Run: `grep -nE "TBD|TODO|FIXME|fill in|to be determined|similar to" /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`

Expected: no real matches. (The phrase "2px 8px padding" in §3.5 may match `2px` regexes — verify the match is the legitimate descriptive text, not an unfinished item.)

- [ ] **Step 2: F-/T- ID consistency check**

Run:
```bash
grep -cE "^\| F-\d+" /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md
grep -cE "^\| T-\d+" /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md
```

Expected: `14` (F-) and `22` (T-).

- [ ] **Step 3: Verify every F-XX referenced in §5 appears in §4**

Run:
```bash
grep -oE "F-\d+" /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md | sort -u
```

Expected output contains F-01 through F-14 (the audit findings), and possibly T-01 through T-22 (the task rows). Confirm every F-XX that appears in §5 also appears in §4. Fix any orphan.

- [ ] **Step 4: Verify ADR-006 cross-references**

Run:
```bash
grep -nE "ADR-006" /Users/sandbox1/Workspace/personal/Internal-hub/docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md
```

Expected: at least 3 references — in the frontmatter (`related`), in §3.1's "Alignment with ADR-006" line, in §5 Phase 1 (T-01), and in §7 References.

- [ ] **Step 5: If any check fails, edit the spec inline and re-run the failing check**

---

## Task 5: Commit the spec

**Files:** `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`

- [ ] **Step 1: Stage the spec**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git add docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`

Expected: no output.

- [ ] **Step 2: Confirm only the spec is staged**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git diff --cached --name-only`

Expected: exactly one path — `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`. If other files appear, **stop and ask the user** — never commit unrelated work.

- [ ] **Step 3: Commit**

Run:
```bash
cd /Users/sandbox1/Workspace/personal/Internal-hub && \
  git commit -m "docs(spec): UX/UI consistency audit + reusable-unit component roadmap" \
  --trailer "Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

Expected: commit succeeds with a new SHA; `git log --oneline -1` shows the new commit at the top.

- [ ] **Step 4: Note the commit SHA for the wiki update**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git rev-parse --short HEAD`

Expected: an 8-12 character hex SHA. Save it — Task 6 and Task 7 will reference it.

---

## Task 6: Update `wiki/log.md` with the audit entry

**Files:** Modify `wiki/log.md` — add a new entry at the **top** of the file (per the wiki "newest first" rule).

- [ ] **Step 1: Read the current top entry to learn the entry shape**

Run: `head -30 /Users/sandbox1/Workspace/personal/Internal-hub/wiki/log.md`

Expected: a dated entry with a `## YYYY-MM-DD` heading and a brief summary of recent work.

- [ ] **Step 2: Add the new entry at the top**

Insert the following block **above** the current top entry (i.e., the first line of the new file):

```markdown
## 2026-06-10 — UX/UI consistency audit + reusable-unit component roadmap

Spec: `[[2026-06-10 UX/UI consistency audit]]` (`docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`). 12 themes, 14 findings (5 P0, 6 P1, 3 P2), 3-phase roadmap (foundations → consolidation → refinement). Highest-leverage gaps: card surface duplication (15 files, ADR-006 work), avatar (14 inline copies), focus ring mixin (12 files), IconButton (1 inline), Pill (3 files). Plan: `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` (22 tasks). ADR-006 to be ratified next (Task 9).
```

Verify the entry sits above the previous top entry by reading the first 5 lines.

- [ ] **Step 3: Confirm only `wiki/log.md` is staged**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git diff --cached --name-only`

Expected: exactly one path — `wiki/log.md`. If other files appear (e.g. AGENTS.md, Button.tsx, poll files from the in-progress poll-v2 work), run `git reset` and re-stage only `wiki/log.md`. The pre-existing modifications to AGENTS.md, Button.tsx, CLAUDE.md, poll files, hot.md, etc. are out of scope for this plan and must not be swept in.

- [ ] **Step 4: Commit the log update**

Run:
```bash
cd /Users/sandbox1/Workspace/personal/Internal-hub && \
  git commit -m "docs(wiki): log UX/UI consistency audit + roadmap" \
  --trailer "Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

Expected: commit succeeds.

---

## Task 7: Update `wiki/hot.md` with the audit summary

**Files:** Modify `wiki/hot.md` — add a new "Recent Facts" bullet and a new "Recent Changes" entry.

- [ ] **Step 1: Read the current hot.md to see the bullet style**

Run: `cat /Users/sandbox1/Workspace/personal/Internal-hub/wiki/hot.md | head -50`

Expected: a `## Key Recent Facts` section with bullet points, and a `## Recent Changes` section.

- [ ] **Step 2: Add a "Recent Facts" bullet**

In the `## Key Recent Facts` section, add a new bullet (location: anywhere reasonable; after the v2 poll blocker bullet is fine):

```markdown
- **UX/UI consistency audit + reusable-unit component roadmap (this session)**: 12 themes, 14 findings (5 P0, 6 P1, 3 P2), 3-phase roadmap. Highest-leverage gaps: card surface (15 files, ADR-006), Avatar (14 inline copies), focus ring mixin (12 files), IconButton (1 inline), Pill (3 files). Spec at `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`. Plan at `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`. ADR-006 to be ratified as a follow-up.
```

- [ ] **Step 3: Add a "Recent Changes" entry**

In the `## Recent Changes` section, add a new bullet:

```markdown
- **UX/UI consistency audit + roadmap spec landed (this session)**:
  - 12 themes, 14 findings, 3-phase roadmap
  - 5 P0 (Card surface, Avatar, IconButton, FocusRing mixin, ADR-006 ratification)
  - 6 P1 (Token gaps, Pill, Icon, ProgressBar, inlined px, EmptyState consolidation)
  - 3 P2 (Count text, disabled-button tests, box-sizing — deferred)
  - 22-task plan: foundations (Phase 1) → consolidation (Phase 2) → refinement (Phase 3)
  - **Created**: `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` (spec) and `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` (plan)
  - **Pending**: ADR-006 ratification (Task 9 of the plan)
```

- [ ] **Step 4: Confirm only `wiki/hot.md` is staged**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git diff --cached --name-only`

Expected: exactly one path — `wiki/hot.md`. If other files appear, run `git reset` and re-stage only `wiki/hot.md`. The pre-existing modifications to AGENTS.md, Button.tsx, CLAUDE.md, poll files, log.md, etc. are out of scope.

- [ ] **Step 5: Commit the hot update**

Run:
```bash
cd /Users/sandbox1/Workspace/personal/Internal-hub && \
  git commit -m "docs(wiki): reflect UX/UI audit + roadmap in hot cache" \
  --trailer "Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

Expected: commit succeeds.

---

## Task 8: Update `wiki/_index.md` Decisions section

**Files:** Modify `wiki/_index.md` — update the Decisions block to point to ADR-006 (the file will be created in Task 9; the wikilink can be added now because it resolves once the file exists).

- [ ] **Step 1: Add ADR-006 to the Decisions list in `wiki/_index.md`**

Read the current Decisions block:

Run: `grep -A 10 "Decisions (Architecture Decision Records)" /Users/sandbox1/Workspace/personal/Internal-hub/wiki/_index.md`

Add the following line directly after the existing ADR-004 line:

```markdown
  - [[ADR-006: Presentational components own no visual containers]] — feature/ui components render content only; the page/widget layer owns card visuals (created in Task 9)
```

- [ ] **Step 2: Confirm only `wiki/_index.md` is staged**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git diff --cached --name-only`

Expected: exactly one path — `wiki/_index.md`. If other files appear, run `git reset` and re-stage only `wiki/_index.md`.

- [ ] **Step 3: Commit the index update**

Run:
```bash
cd /Users/sandbox1/Workspace/personal/Internal-hub && \
  git commit -m "docs(wiki): link ADR-006 in index (file pending Task 9)" \
  --trailer "Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

Expected: commit succeeds. (The wikilink will be a broken link until Task 9 creates the file. If the wiki has a lint step that fails on broken links, **stop here and run Task 9 before committing this** — see wiki-scaffold-mode-b skill for the wiki-lint workflow.)

---

## Task 9: Create ADR-006

**Files:** Create `wiki/decisions/006-presentational-components-own-no-visual-containers.md`.

- [ ] **Step 1: Read the ADR template**

Run: `ls /Users/sandbox1/Workspace/personal/Internal-hub/wiki/_templates/ 2>/dev/null`

Expected: a `decision.md` (or similarly named) template. Read it.

Run: `cat /Users/sandbox1/Workspace/personal/Internal-hub/wiki/_templates/decision.md 2>/dev/null`

If the template exists, use it as the skeleton for ADR-006. If not, follow the shape of the existing ADRs in `wiki/decisions/`.

- [ ] **Step 2: Read ADR-004 as a style reference**

Run: `cat /Users/sandbox1/Workspace/personal/Internal-hub/wiki/decisions/004-*.md`

Expected: a clear `## Context`, `## Decision`, `## Consequences` structure (or equivalent). Match the structure.

- [ ] **Step 3: Write ADR-006**

Create the file with the following content (adjust to match the project's existing ADR style if it differs):

```markdown
---
type: decision
status: accepted
title: 'ADR-006: Presentational components own no visual containers'
date: 2026-06-10
tags: [adr, design-system, direction-7, fsd]
related:
  - ADR-001 (Direction 7 Design)
  - "[[2026-06-10 UX/UI consistency audit]]" (the audit that surfaced this)
---

# ADR-006: Presentational components own no visual containers

## Context

A 2026-06-10 audit of the `internal-hub` codebase ([[2026-06-10 UX/UI consistency audit]]) found that the "card" visual primitive — `background.surface` + 1px border + `borderRadius.lg/xl` + `transition: border-color` — is inlined in **15 files** across `src/features/`, `src/pages/`, and `src/shared/ui/`. `shared/ui/Card` exists but is not used as the canonical surface by any feature module. The repetition has already caused one production bug (the `FortuneHistoryListModern` 13px width overflow) and will continue to compound as the project grows.

The recommended draft in `wiki/hot.md` has been the implicit working principle; this ADR ratifies it.

## Decision

**Presentational components own no visual containers.** A feature/ui component (`src/features/*/ui/*.tsx`, `src/entities/*/ui/*.tsx`, primitive wrappers in `src/shared/ui/`) is responsible only for *what it renders* — typography, layout, and content. *Visual surface* properties (background, border, border-radius, box-shadow) belong to one of:

1. The **page or widget** layer (`src/pages/`, `src/widgets/`) — for one-off compositions (`HeroCard`, `SideCard`).
2. The **shared `Card` primitive** (`src/shared/ui/Card`) — for reusable surface variants. The current primitive must grow `$variant: 'surface' | 'container' | 'inset'` so feature code can compose without rolling its own.

Specifically:
- `src/features/fortune/ui/FortuneHistoryListModern.Container` (deleted, replaced with a transparent `ScrollArea`) is the model — content returns a transparent region, the parent owns the card visual.
- The audit's Phase 2 task list (T-08 through T-13) is the concrete migration plan.

## Consequences

**Positive.**
- One source of card visuals — changes propagate via the primitive, not a project-wide grep.
- Nested-card patterns become safe by default (no more 13px overflows).
- ADR-006 becomes the lens for new components: "is this visual surface or content?" — if surface, it goes in `Card` or the page, not the feature.
- Design-review agent (`.opencode/agents/design-reviewer.md`) gets a clear rule to enforce on PRs.

**Negative.**
- `Card` primitive's API must grow to absorb the use cases — slight up-front cost.
- Existing feature code needs a migration pass (the audit's Phase 2, ~10 tasks). The migration is mechanical and reviewable per-task.

**Neutral.**
- The `box-sizing: content-box` decision (per `wiki/hot.md` "Project-wide hygiene") is unaffected — ADR-006 works with the current default. A future `box-sizing: border-box` reset is a separate concern.
- The motion system (`MotionWrapper`, `MotionSpan`) is unaffected — presentational components may still compose with motion.

## Implementation

The plan `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` Task 1 (T-01) ratifies this ADR; Tasks T-08 through T-13 execute the migration in Phase 2.

## References

- [[2026-06-10 UX/UI consistency audit]] — the audit that surfaced the need
- [[ADR-001: Direction 7 Design]] — the design language this principle serves
- `wiki/hot.md` — the "Recent Spins width-overflow fix" entry that demonstrated the need
- `src/shared/ui/Card/Card.tsx` — the primitive that will absorb the variants
```

- [ ] **Step 4: Verify the file**

Run: `ls -la /Users/sandbox1/Workspace/personal/Internal-hub/wiki/decisions/006-*.md && head -5 /Users/sandbox1/Workspace/personal/Internal-hub/wiki/decisions/006-*.md`

Expected: file exists, frontmatter is valid YAML, `status: accepted`.

- [ ] **Step 5: Confirm only the ADR-006 file is staged**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git diff --cached --name-only`

Expected: exactly one path — `wiki/decisions/006-presentational-components-own-no-visual-containers.md`. If other files appear, run `git reset` and re-stage only the ADR file.

- [ ] **Step 6: Commit the ADR**

Run:
```bash
cd /Users/sandbox1/Workspace/personal/Internal-hub && \
  git commit -m "docs(adr): ADR-006 presentational components own no visual containers" \
  --trailer "Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

Expected: commit succeeds.

---

## Task 10: Final verification

**Files:** none (read-only verification)

- [ ] **Step 1: Verify all 5 commits are in the log**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git log --oneline -10`

Expected: the 5 new commits from this plan are at the top, in this order:
1. `docs(spec): UX/UI consistency audit + reusable-unit component roadmap`
2. `docs(wiki): log UX/UI consistency audit + roadmap`
3. `docs(wiki): reflect UX/UI audit + roadmap in hot cache`
4. `docs(wiki): link ADR-006 in index (file pending Task 9)`
5. `docs(adr): ADR-006 presentational components own no visual containers`

(If Task 8 was deferred pending Task 9, only 4 commits appear, in the order 1, 2, 3, 5. That's acceptable.)

- [ ] **Step 2: Verify the working tree is clean (no uncommitted changes to scope files)**

Run: `cd /Users/sandbox1/Workspace/personal/Internal-hub && git status --porcelain | grep -vE "^( M|M | M| M) (AGENTS\.md|CLAUDE\.md|src/features/poll|src/shared/ui/Button|wiki/hot\.md|wiki/log\.md)$" | grep -vE "^\?\? (\.raw/|src/shared/ui/Button/Button\.test\.tsx|wiki/qa/|wiki/tasks/poll-build-blocker-baseline\.md)$"`

Expected: empty output. The poll-v2 work, AGENTS.md, CLAUDE.md, Button.tsx, hot.md, log.md are the pre-existing modifications; they are out of scope. The new files in this plan (spec, plan, ADR-006) are all committed. **No unexpected modifications.**

- [ ] **Step 3: Final summary message to the user**

Report:
- The spec is at `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` (committed).
- The plan is at `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` (this file).
- ADR-006 is at `wiki/decisions/006-presentational-components-own-no-visual-containers.md` (committed).
- `wiki/log.md` and `wiki/hot.md` and `wiki/_index.md` are updated.
- The 22-task implementation roadmap is ready to pick up — Phase 1 (T-01 to T-07) is the next concrete work; it ships 5 new primitives + the ADR with no production call sites touched.

---

## Out of scope for this plan (carried forward)

The following are *intentionally* not implemented by this plan:

- **Phase 1 implementations** (T-01 through T-07) — the primitives and tokens. These become their own plan, possibly split per-primitive, when the user picks up the audit's recommendations.
- **Phase 2 migrations** (T-08 through T-18) — the call-site rewrites. Per-primitive, per-feature plans.
- **Phase 3 refinement** (T-19 through T-22) — cleanup. Per-task plans.
- **`box-sizing` reset** (F-13, T-22) — deferred to a follow-up spec, per the §6 open question in the spec.
- **Wiki lint** — if the project runs a wiki-lint step in CI, the new ADR and updates should be linted. Run `.opencode/skills/wiki-scaffold-mode-b` (or the project's equivalent) before the next PR.

---

## Self-review (run after writing the plan)

- [ ] **Spec coverage:** Each §3 theme in the spec is mapped to one or more F-XX finding, which is mapped to one or more T-XX task. Confirmed by the cross-references in §5.
- [ ] **Placeholder scan:** No TBD/TODO/FIXME/"fill in"/"similar to" in the plan.
- [ ] **Type consistency:** All file paths in the plan match the verified paths from the spec (`/Users/sandbox1/Workspace/personal/Internal-hub/...`).
- [ ] **Verification commands:** Every Bash step has a concrete `Run:` and `Expected:`. The verification steps are the "tests" for a documentation plan.
