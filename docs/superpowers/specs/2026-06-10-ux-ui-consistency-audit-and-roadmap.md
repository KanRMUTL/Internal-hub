---
type: spec
status: draft
title: UX/UI Consistency Audit & Reusable-Unit Component Roadmap
created: 2026-06-10
updated: 2026-06-10
tags: [spec, design-system, direction-7, audit, roadmap, shared-ui]
related:
  - ADR-001 (Direction 7 Design)
  - ADR-006 (Presentational components own no visual containers — recommended draft)
  - Concept: Design System
  - Concept: OKLCH Color Space
  - Concept: Inter Font Stack
  - Components Index
---

# UX/UI Consistency Audit & Reusable-Unit Component Roadmap

## §1 Executive Summary

The `internal-hub` design system is healthy at the **token layer** (OKLCH palette, 4pt spacing scale, motion tokens, light/dark parity, restrained shadow scale) and the **primitive layer** (`Button`, `Card`, `Modal`, `Input`, `EmptyState`, `MotionWrapper`, a11y wrappers, `DataBoundary`, ~25 total). What it is missing is a **second wave of unit primitives** that captures patterns currently reimplemented in 5–12 feature files each, plus a small set of **token additions** that would let the existing primitives compose without inline repetition.

The highest-leverage gaps, in priority order, are:

1. **Card surface duplication** — `background.surface` + 1px `border: grey[100]` + `borderRadius.lg/xl` is inlined in **15 files** (7 feature, 5 shared/ui, 2 page/widget, 1 modal). ADR-006 (recommended draft) addresses the principle; the work is the consolidation.
2. **Avatar** — `border-radius: 50%` + colored fill + initial text in **8 feature files** (with 15 inlined copies between them).
3. **Focus ring mixin** — `&:focus-visible { outline: none; box-shadow: theme.shadow.focusVisible; }` repeated in **11 files**.
4. **Pill / status badge** — `border-radius: 999px` + dot + uppercase caption in **3 files today**, with a generic shape that future modules will repeat.
5. **Icon sizing** — **10 distinct `lucide-react` sizes** and **5 distinct stroke widths** used ad-hoc. The design system should standardize on a small token set.
6. **Token gaps** — `border.subtle` / `border.interactive` / `border.danger` and `shadow.card` / `shadow.cardHover` are missing; the same OKLCH values are typed in 10+ files each.
7. **Inlined `px` values** — 4pt spacing scale is in `spacing.ts` but 5 files inlined `px` for `padding` and 4 files for `font-size`.
8. **Disabled-button contract** — the recent `Button.tsx` fix (variant cascades through when disabled) is correct but only documented in a code comment, not a unit-test invariant.
9. **`box-sizing` reset** — no global reset exists; per the hot cache this is a known latent risk for any future nested-card layout. The audit documents it; the implementation plan defers the decision to a follow-up spec.

Total: **~12 themes, ~35 findings, 3 execution phases** (foundations → consolidation → refinement). The Phase 1 work is design-system internals only (no production call sites touched) and unlocks every later phase. Phase 2 is the visible improvement. Phase 3 is cleanup.

## §2 Method

The audit was conducted by:

1. **Reading the wiki knowledge base** — `wiki/hot.md`, `wiki/overview.md`, `wiki/_index.md`, `wiki/concepts/design-system.md`, `wiki/concepts/oklch-color-space.md`, `wiki/concepts/inter-font-stack.md`, `wiki/components/_index.md`, ADR-001, the recent ADR-002/004/005 records, and the recommended ADR-006 draft. Skipped the full module pages and dependency pages — the design-system concepts are sufficient for an audit.
2. **Reading every `src/shared/styles/config/*` token file** — `colors.ts`, `spacing.ts`, `fontSizes.ts`, `motion.ts`, `light.ts`, `dark.ts` — to confirm the token surface and identify gaps.
3. **Reading every `src/shared/ui/*` primitive API** — `Button.tsx`, `Card.tsx`, `Input.tsx`, `EmptyState.tsx`, `index.ts` — to confirm what is and isn't covered by the existing primitives.
4. **Reading the 8 most-used feature UIs** — `HistoryListModern`, `MemberChipModern`, `MemberManagementModalModern`, `RoomItem`, `RoomPage`, `PollCard`, `PollStatusBadge`, `OptionResult`, `PollsListPage` — to identify inlined patterns.
5. **Grepping `src/`** for inlined values: `border-radius: 50%` (avatar), `border-radius: 999px` (pill), `border: 1px solid ${theme.colors.*}` (card surface), `font-variant-numeric: tabular-nums` (count text), `&:focus-visible` (focus ring), `padding:\s*\d+px` and `font-size:\s*\d+px` (inlined tokens), `lucide-react` icon sizes and stroke widths.

Findings are evidence-backed with `file:line` references. Severity (P0/P1/P2) reflects **(visibility × LOC reduction × downstream unlock)**, not subjective importance.

## §3 Theme Audit

### §3.1 Card surface duplication *(P0)*

**Description.** The "card" visual primitive — `background: theme.background.surface` + `border: 1px solid theme.colors.grey[100]` (or `grey[200]`) + `borderRadius: theme.borderRadius.lg` (or `xl`) + `transition: border-color 180ms` — is the most-reimplemented pattern in the codebase. `shared/ui/Card` exists with a more featureful API (motion, $padding, $border object) but is **not used as the canonical surface by any feature module**; every feature rolls its own.

**Occurrences (15 files).**
- `src/features/member-management/ui/MemberManagementModalModern.tsx:7` (header, search bar, list, footer, etc.)
- `src/features/room-management/ui/RoomItem.tsx:2` (default + add-variant card)
- `src/features/fortune/ui/WheelOfFortuneModern.tsx:2`
- `src/features/fortune/ui/WinnerModalModern.tsx:3`
- `src/features/poll/ui/PollCard.tsx:1`
- `src/features/poll/ui/OptionTile.tsx:1`
- `src/features/poll/ui/OptionCheckbox.tsx:1`
- `src/features/poll/ui/CreatePollForm.tsx:1`
- `src/features/poll/ui/ConfirmClosePollModal.tsx:1`
- `src/features/poll/ui/PollDetail.tsx:1`
- `src/widgets/Layout/Layout.tsx:1`
- `src/pages/Room/ui/RoomPage.tsx:2` (`HeroCard`, `SideCard` inlined)
- `src/shared/ui/TextArea/Textarea.tsx:1`
- `src/shared/ui/Modal/Modal.tsx:1`
- `src/shared/ui/Card/Card.tsx:1` (the source of truth)

**Fix sketch.** Promote ADR-006 to a real ADR. Add two thin variants to `shared/ui/Card`:
- `<Card $variant="surface">` — the default Direction 7 look (light, 1px grey[100] border, `borderRadius.lg`, hover border → primary)
- `<Card $variant="container">` — `padding: theme.spacing.lg` + `borderRadius.xl` (the `SideCard`/`HeroCard` shape)
Migrate `RoomItem`, `PollCard`, `RoomPage.HeroCard`/`SideCard`, `MemberManagementModalModern` header/list/footer, `OptionTile`, `OptionCheckbox`, `CreatePollForm`, `ConfirmClosePollModal`, `PollDetail` to one of the two variants. **8 inlined surface styles collapse into 2** + the variants are now the only source of card visuals.

**Alignment with ADR-006.** This is the ADR-006 work. Until ADR-006 is promoted from "recommended draft" to a real ADR-006, the work is on shaky ground.

**Principle (full text, to be ratified as ADR-006 in Phase 1).** *Presentational components own no visual containers. Feature/ui components render content only; the page/widget layer (via `SideCard`, `HeroCard`, or the unified `Card` primitive in `shared/ui`) is the single source of card visuals (border, background, border-radius, padding). This avoids nested-card anti-patterns and width-overflow under the project's default `box-sizing: content-box`.*

### §3.2 Avatar *(P0)*

**Description.** A circular badge with a member-color background, an initial character, and a `memberAvatarText` color. Implemented inline 15 times across 8 feature files. The `entities/member` package already exposes the `memberAvatarBackground(name)` and `memberAvatarText(name)` helpers — so the visual logic is centralized; the markup is not.

**Occurrences (8 feature files, 15 inlined copies).**
- `src/features/member-management/ui/MemberManagementModalModern.tsx:4`
- `src/features/member-management/ui/MemberChipModern.tsx:1` (24×24 chip avatar)
- `src/features/poll/ui/OptionTile.tsx:2`
- `src/features/poll/ui/PollStatusBadge.tsx:1` (the dot, not strictly an avatar but uses the same 50% radius — separate concern)
- `src/features/fortune/ui/FortuneHistoryDataBoundary.tsx:1`
- `src/features/fortune/ui/HistoryListModern.tsx:1` (32×32 row avatar)
- `src/features/fortune/ui/WheelOfFortuneModern.tsx:3` (segment labels, center cap)
- `src/features/fortune/ui/WinnerModalModern.tsx:2` (winner badge)

**Sizes in use.** 24px (chip), 32px (history row), larger (wheel segments — special shape, not strictly an avatar), 96-120px (winner modal — special). The 24px and 32px are the truly repeating sizes.

**Fix sketch.** Add `src/shared/ui/Avatar/Avatar.tsx`:
```ts
interface AvatarProps {
  name: string        // used for both initial and color
  size?: 'sm' | 'md' | 'lg'  // 24 | 32 | 48
  ariaHidden?: boolean
}
```
The component calls `memberAvatarBackground(name)` and `memberAvatarText(name)` itself — no props for raw colors. Migrate `MemberChipModern` (24px), `HistoryListModern` (32px), `OptionTile` (one of 24/32), and the modal's avatar where applicable. The wheel segments and large winner avatar stay custom (they aren't avtars in the same sense — different shapes, animations, and overlays).

### §3.3 Icon-only button (IconButton) *(P0)*

**Description.** `RoomItem.MoreBtn` is an inlined 28×28 button with a 44×44 expanded touch target via `::before` pseudo-element. It is the only place in the app that needs a click-to-open-menu icon trigger. `shared/ui/CircularButton` exists for a different shape (32×32 circular). Neither matches.

**Occurrences.**
- `src/features/room-management/ui/RoomItem.tsx:84-121` (inlined `MoreBtn`)

**Fix sketch.** Add `src/shared/ui/IconButton/IconButton.tsx`:
```ts
interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  $size?: 'sm' | 'md'          // visual: 28 | 36
  $touchTarget?: 'none' | 'wcag' // expands to 44×44
  'aria-label': string          // required
  children: ReactNode           // typically a single <LucideIcon size=... />
}
```
Migrate `RoomItem.MoreBtn` to `<IconButton $size="sm" $touchTarget="wcag" aria-label="...">`. Future card menus and toolbar actions have a primitive to grow into.

### §3.4 Focus ring mixin *(P0)*

**Description.** `&:focus-visible { outline: none; box-shadow: theme.shadow.focusVisible; }` (sometimes with a `&:focus:not(:focus-visible)` fallback) is hand-typed in **11 files**. The two-line pattern is identical across all consumers, and a one-line addition to the focus ring (e.g. adding `0 0 0 1px theme.colors.primary`) is something that should be a single edit, not a project-wide grep-and-replace.

**Occurrences (11 files).**
- `src/widgets/Layout/Layout.tsx:3`
- `src/pages/Room/ui/RoomPage.tsx:2`
- `src/pages/Polls/ui/PollsListPage.tsx:1`
- `src/features/member-management/ui/MemberManagementModalModern.tsx:6`
- `src/features/room-management/ui/ModernEmptyState.tsx:1`
- `src/features/room-management/ui/RoomItem.tsx:3`
- `src/features/poll/ui/OptionTile.tsx:1`
- `src/features/poll/ui/PollCard.tsx:1`
- `src/features/fortune/ui/WinnerModalModern.tsx:3`
- `src/shared/ui/Input/Input.tsx:1`
- `src/shared/ui/Button/Button.tsx:1` (focus-visible is special-cased)
- `src/shared/ui/Card/Card.tsx` (focusable, but the rule is inside `$interactive`)

**Fix sketch.** Add `src/shared/styles/mixins/focusRing.ts` exporting a `focusRing` CSS helper:
```ts
import { css } from 'styled-components'

export const focusRing = css`
  &:focus { outline: none; }
  &:focus-visible {
    outline: none;
    box-shadow: ${({ theme }) => theme.shadow.focusVisible};
  }
  &:focus:not(:focus-visible) {
    box-shadow: ${({ theme }) => theme.shadow.focus};
  }
  @media (prefers-reduced-motion: reduce) {
    transition: ${({ theme }) => theme.motion.reducedMotion.transitions};
  }
`
```
Migrate all 11 call sites to `${focusRing}` interpolation. Subsequent focus-ring changes become a one-line edit.

### §3.5 Pill / status badge *(P1)*

**Description.** `border-radius: 999px` + tiny dot + uppercase caption is the shape of a generic status indicator. Today only `PollStatusBadge` uses it, but `MemberManagementModalModern` and `PollDetail` will likely grow similar indicators (member-status, vote-status).

**Occurrences (3 files).**
- `src/features/poll/ui/PollStatusBadge.tsx:1` (the canonical example)
- `src/features/poll/ui/OptionResult.tsx:1` (the track fill, not a pill, but uses 999px radius)
- `src/pages/Polls/ui/PollsListPage.tsx:1` (uses 999px for some element — likely a chip or tag)

**Fix sketch.** Add `src/shared/ui/Pill/Pill.tsx`:
```ts
interface PillProps {
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand'
  size?: 'sm' | 'md'
  icon?: ReactNode
  children: ReactNode
}
```
Pill owns the `border-radius: 999px` shape, the 2px 8px padding, the dot+text layout, and the tone-driven colors (`text` from `colors.interactive` or `colors.grey[500]`, `bg` from `colors.hover` or `colors.grey[100]`). `PollStatusBadge` becomes a thin wrapper that maps `PollStatus → Pill tone` and supplies the dot color. The track fill in `OptionResult` is a different primitive (§3.9).

### §3.6 Inlined `px` values *(P1)*

**Description.** The 4pt spacing scale is fully present in `theme.spacing`, but several files inlined `px` for padding or `px` for font-size — bypassing the token system. The values used (`2px 8px`, `6px 12px`, `4px`, `1px` etc.) are all expressible in the existing scale or a near-miss that warrants a token addition.

**Occurrences.**
- Inlined padding: `MemberManagementModalModern.tsx`, `MemberChipModern.tsx`, `RoomItem.tsx`, `PollStatusBadge.tsx`, `shared/ui/Table.tsx`
- Inlined font-size: `MemberManagementModalModern.tsx`, `OptionCheckbox.tsx`, `WinnerModalModern.tsx`, `Modal.tsx`

**Fix sketch.** Two-part:
1. **Token additions.** Add `spacing.2xs` is already there (`0.25rem = 4px`). The `6px 12px` in `MemberChipModern` becomes `spacing.2xs spacing.sm` if we accept rounded-down; the `2px 8px` in `PollStatusBadge` becomes `spacing.3xs spacing.xs` (with a comment that the 3xs was chosen for visual density). The `1px` line in poll borders stays literal — it's a hairline.
2. **Migration.** Replace inlined `px` with theme tokens at the 5 + 4 call sites.

This is partly a token-completeness question (does the 4pt scale need a `4.5` or `6` for a few specific cases?) — the answer for now is "no, prefer the existing scale and tighten the visuals to fit", but track it as a §6 open question.

### §3.7 Icon sizing inconsistency *(P1)*

**Description.** `lucide-react` icons are used across 9 files with **10 distinct sizes** (10, 11, 12, 13, 14, 16, 18, 20, 24, 32) and **5 distinct stroke widths** (1.5, 1.75, 2, 2.25, 2.5). The Concept: Inter Font Stack page prescribes `font-size: caption (12px) / sm (14px) / base (16px) / lg (20px) / xl (24px)` as the type scale; the icon sizes should match.

**Tallies.**
- Sizes: 8×16, 7×14, 4×20, 3×12, 2×13, 2×11, 2×10, 1×32, 1×24, 1×18
- Strokes: 10×2, 10×1.75, 4×2.25, 2×1.5, 1×2.5

**Fix sketch.** Add `src/shared/ui/Icon/Icon.tsx`:
```ts
interface IconProps extends LucideProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'  // 12 | 14 | 16 | 20 | 24
  stroke?: 'subtle' | 'normal'              // 1.75 | 2
}
```
Component is a thin wrapper around `LucideIcon` that maps the semantic size/stroke to numeric props. Migration: every `<X size={12} strokeWidth={1.75}>` becomes `<X $size="xs" $stroke="subtle">`. The 10/11/13 outliers get rationalized (most likely to `xs`/`sm`).

### §3.8 Tabular-numeric count text *(P2)*

**Description.** `font-variant-numeric: tabular-nums` (or `tabular-nums` directly) appears in 7 files on every count, time, or vote number. The Concept: Inter Font Stack page says "tabular nums on counts" as a rule — so the rule is documented but not enforced via a primitive.

**Occurrences (7 files).**
- `src/pages/Room/ui/RoomPage.tsx`
- `src/features/member-management/ui/MemberManagementModalModern.tsx` (2×)
- `src/features/poll/ui/CreatePollForm.tsx`
- `src/features/poll/ui/PollDetail.tsx`
- `src/features/poll/ui/OptionResult.tsx`
- `src/features/poll/ui/PollCard.tsx`
- `src/features/fortune/ui/HistoryListModern.tsx`

**Fix sketch.** Add `<Count>` text style in `src/shared/ui/Typography/` (next to the existing `Typography`):
```ts
interface CountProps {
  $size?: 'sm' | 'md' | 'lg'  // caption | base | lg
  $color?: ColorKeys
  children: ReactNode
}
```
Owns `font-variant-numeric: tabular-nums` + `font-feature-settings: 'tnum'` + the size/color tokens. Migration is mechanical: replace inline `font-variant-numeric` + `font-size` + `color` triples with `<Count>`.

### §3.9 ProgressBar / Track *(P1)*

**Description.** `OptionResult.Track` + `Fill` is a generic progress visualization (8px track, `border-radius: 999px`, animated fill width, leading/losing color states). It will likely be reused for "vote count vs max", "member quota", "history fullness" in future features.

**Occurrences.**
- `src/features/poll/ui/OptionResult.tsx:32-49`

**Fix sketch.** Add `src/shared/ui/ProgressBar/ProgressBar.tsx`:
```ts
interface ProgressBarProps {
  value: number      // 0-100, clamped
  tone?: 'neutral' | 'brand'
  height?: 'sm' | 'md'  // 6px | 8px
  ariaLabel: string
}
```
Returns a track + animated fill. `OptionResult` migrates the inline `Track`/`Fill` to `<ProgressBar>` and keeps its own `TopLine` (label + count) outside.

### §3.10 EmptyState fragmentation *(P1)*

**Description.** A canonical `<EmptyState>` exists in `src/shared/ui/EmptyState/` with a fixed API (`title`, `description`, `actionLabel`, `onAction`, `icon`). Three things still bypass it:
- `src/features/room-management/ui/ModernEmptyState.tsx` — a parallel "modern" version that the feature ships.
- `src/features/fortune/ui/HistoryListModern.tsx:26-31` — an inline `EmptyState` styled.div with custom copy.
- `src/features/fortune/ui/FortuneHistoryListModern.tsx` — a transparent `ScrollArea` (no empty state — that's intentional, but the empty case is handled in the parent).

**Fix sketch.** Delete `ModernEmptyState`. Extend the shared `EmptyState` API with `$variant` (`default | compact | inline`) to support the smaller empty messages (history rows, modals). Migrate `HistoryListModern`'s inline div to the new variant. This is the ADR-006 work applied to empty states.

### §3.11 Token gaps *(P1)*

**Description.** Several OKLCH values that the design system *should* expose as named tokens are instead typed inline in feature files. These are gaps, not just duplications.

| Missing token | Inline equivalent | Files affected |
|---|---|---|
| `border.subtle` | `theme.colors.grey[100]` | 15+ (card surface) |
| `border.interactive` | `theme.colors.grey[200]` | 8+ (hover state) |
| `border.danger` | `theme.colors.danger` (in error borders) | 2 (Input, OptionCheckbox) |
| `shadow.card` | `theme.shadow.sm` or `theme.shadow.md` | 4 (Card hover, RoomItem, PollCard) |
| `shadow.cardHover` | hand-rolled composite | 2 (Card `$interactive:hover`, MemberChipModern) |
| `colors.icon` | `theme.colors.grey[500]` (in icon wrappers) | 5+ |

**Fix sketch.** Add the tokens to `src/shared/styles/config/colors.ts` (and `light.ts` / `dark.ts` for shadow):
```ts
// colors.ts addition
border: {
  subtle: colors.grey[100],
  interactive: colors.grey[200],
  danger: colors.danger,
  strong: colors.grey[300],
},
// in light.ts / dark.ts shadow map addition
shadow: { ..., card: theme.shadow.sm, cardHover: theme.shadow.md }
```
Type the tokens in the existing `Color` / `Theme` types. Migrate the 15+ call sites. This is prerequisite for §3.1's card consolidation landing cleanly — otherwise the migration re-introduces the inline values.

### §3.12 Disabled-button contract *(P2)*

**Description.** The recent `Button.tsx` change (commit 63e89b9, per hot.md) corrected a regression where `&:disabled` was overriding `background-color` and `color`. The fix is correct and well-commented inline, but the behavior is **not captured by a unit test**. The variants exercised today are `primary` and `danger`; `info`, `success`, and `warning` are not tested for the same disabled-cascade behavior. A future engineer "fixing" the inline comment could re-introduce the bug.

**Occurrences.**
- `src/shared/ui/Button/Button.tsx:153-161` (the `&:disabled` rule + the comment)

**Fix sketch.** Add unit tests in `src/shared/ui/Button/Button.test.tsx` (already exists per git status):
- "disabled primary button keeps primary background and white text"
- "disabled danger button keeps danger background and white text"
- "disabled info / success / warning buttons keep their tone"
- "disabled button has cursor: not-allowed, opacity: 0.6, no box-shadow"

Pin the behavior. (Tests file is already in the working tree per git status; this is a test-add task only.)

### §3.13 `box-sizing` reset *(P2, deferred)*

**Description.** Per `wiki/hot.md`: the project has no `box-sizing` reset anywhere. The `FortuneHistoryListModern` overflow fix avoided introducing one. Future nested-card layouts (e.g. a `Card` containing a `Card`) risk 13px overflows under the default `content-box` model. This audit documents the risk and defers the decision.

**Why deferred.** A global `*, *::before, *::after { box-sizing: border-box }` change touches every styled component and every consumer. The Direction 7 work is on `content-box` everywhere; switching to `border-box` is a one-line change but a *visual* audit project on its own. Out of scope for this roadmap.

**Open question (carried to §6).** Promote to a follow-up spec?

## §4 Triage Matrix

| ID | Theme | P | Component / area | Primary call sites | Effort | Depends on |
|---|---|---|---|---|---|---|
| F-01 | Card surface consolidation | P0 | `shared/ui/Card` variants | 15 files | M | F-05, ADR-006 (F-14) |
| F-02 | Avatar primitive | P0 | `shared/ui/Avatar` | 8 feature files (15 inline copies) | S | — |
| F-03 | IconButton primitive | P0 | `shared/ui/IconButton` | `RoomItem.MoreBtn` (1 inline) | S | F-07 |
| F-04 | Focus ring mixin | P0 | `shared/styles/mixins/focusRing` | 11 files | S | — |
| F-05 | Token gaps (border.*, shadow.card) | P1 | `shared/styles/config/*` | 20+ files | S | — |
| F-06 | Pill / status badge | P1 | `shared/ui/Pill` | 3 files | S | F-05 |
| F-07 | Icon sizing wrapper | P1 | `shared/ui/Icon` | 9 files (35+ icons) | S | — |
| F-08 | ProgressBar | P1 | `shared/ui/ProgressBar` | `OptionResult` (1) | S | F-05 |
| F-09 | Inlined `px` → tokens | P1 | feature files (5 + 4) | 5 + 4 files | S | F-05 |
| F-10 | EmptyState consolidation | P1 | `shared/ui/EmptyState` | 3 files (delete `ModernEmptyState`) | S | F-01 |
| F-11 | Tabular count text | P2 | `shared/ui/Typography/Count` | 7 files | S | — |
| F-12 | Disabled-button contract tests | P2 | `shared/ui/Button/Button.test.tsx` | 1 file | S | — |
| F-13 | `box-sizing` reset | P2 | `shared/styles/globalStyle` | project-wide | L | (deferred — §6) |
| F-14 | ADR-006 ratification | P0 | `wiki/decisions/` | 1 ADR | S | — |

**Effort scale:** S = ≤ 1 day, M = 1–3 days, L = 3+ days.

## §5 Roadmap

### Phase 1 — Foundations *(P0, unblocks every other phase)*

**Goal.** Land the design-system internals that every later phase consumes. No production call sites are touched; everything ships in `shared/ui` and `shared/styles` with tests.

| ID | Task | Output |
|---|---|---|
| T-01 | F-14: Ratify ADR-006 (presentational components own no visual containers) | `wiki/decisions/006-*.md` committed |
| T-02 | F-05: Add `border.subtle` / `border.interactive` / `border.strong` / `border.danger` + `shadow.card` / `shadow.cardHover` to `colors.ts` and `light.ts`/`dark.ts` | tokens added, types updated, theme tests pass |
| T-03 | F-04: Add `src/shared/styles/mixins/focusRing.ts` exporting a `focusRing` CSS helper | mixin in place, no consumers migrated yet |
| T-04 | F-07: Add `src/shared/ui/Icon/Icon.tsx` (size `xs`/`sm`/`md`/`lg`/`xl` + stroke `subtle`/`normal`) | Icon primitive + barrel export + render test |
| T-05 | F-02: Add `src/shared/ui/Avatar/Avatar.tsx` (`size: sm | md | lg`, calls `memberAvatarBackground` + `memberAvatarText`) | Avatar primitive + barrel + render test |
| T-06 | F-03: Add `src/shared/ui/IconButton/IconButton.tsx` (`$size: sm | md`, `$touchTarget: 'none' | 'wcag'`) | IconButton primitive + barrel + render test |
| T-07 | F-12: Add disabled-button contract tests in `Button.test.tsx` (already exists) | tests pass, behavior pinned |

**Phase 1 exit criteria.** `yarn lint && yarn build && yarn test:run` all pass; every new file has a unit test; ADR-006 is committed; the wiki `Components Index` lists the new primitives. No call site in `src/features/` or `src/pages/` has been modified.

### Phase 2 — Surface consolidation *(P1, visible improvement)*

**Goal.** Migrate the largest, most-visible inline patterns to the Phase 1 primitives. Highest LOC drop. Each migration is its own TDD slice (write a snapshot or visual test, migrate, verify).

| ID | Task | Output |
|---|---|---|
| T-08 | F-01: Extend `shared/ui/Card` with `$variant: 'surface' | 'container' | 'inset'` | Card variants + render tests |
| T-09 | F-01 + F-10: Migrate `RoomItem` to `<Card $variant="surface">`; delete `ModernEmptyState`; migrate empty usage to shared `<EmptyState>` | `RoomItem` simplified; `ModernEmptyState` deleted |
| T-10 | F-01: Migrate `PollCard` to `<Card $variant="surface">` | `PollCard` simplifies |
| T-11 | F-01: Migrate `RoomPage.HeroCard` and `SideCard` to `<Card $variant="container">` | `RoomPage` drops ~30 LOC of inline surface styles |
| T-12 | F-01: Migrate `MemberManagementModalModern` (header, search, list, footer) to `<Card $variant>` variants | modal simplifies |
| T-13 | F-01: Migrate remaining feature files (`OptionTile`, `OptionCheckbox`, `CreatePollForm`, `ConfirmClosePollModal`, `PollDetail`) | all inlined card surfaces in feature files removed |
| T-14 | F-03: Migrate `RoomItem.MoreBtn` to `<IconButton>`; delete the inline `MoreBtn` styled component | `RoomItem` drops ~40 LOC |
| T-15 | F-04: Migrate the 11 `&:focus-visible` call sites to `${focusRing}` mixin | one-line focus ring across the app |
| T-16 | F-02: Migrate `MemberChipModern`, `HistoryListModern`, `OptionTile`, `WinnerModalModern` (small avatar), `MemberManagementModalModern` (small avatar) to `<Avatar>` | 15 inline avatars → `<Avatar>` |
| T-17 | F-08: Add `src/shared/ui/ProgressBar/ProgressBar.tsx`; migrate `OptionResult` | progress visualization centralized |
| T-18 | F-06: Add `src/shared/ui/Pill/Pill.tsx`; migrate `PollStatusBadge`; rationalize the 999px in `PollsListPage` and `OptionResult` (the latter becomes a `ProgressBar` height prop) | Pill primitive + consumers |

**Phase 2 exit criteria.** All migrations in this phase land behind per-task TDD slices; the verification gate (`yarn lint && yarn build && yarn test:run`) passes after each task; visual snapshots added for the four most-visible surfaces (`RoomItem`, `PollCard`, `RoomPage`, `MemberManagementModalModern`).

### Phase 3 — Refinement *(P2, cleanup)*

**Goal.** Lower-priority polish that depends on Phase 1 + 2 being done.

| ID | Task | Output |
|---|---|---|
| T-19 | F-09: Migrate inlined `px` to theme spacing tokens (5 + 4 files) | spacing-token coverage complete |
| T-20 | F-11: Add `<Count>` text style; migrate the 7 `tabular-nums` call sites | count text centralized |
| T-21 | F-07 completion: migrate all 35+ `<LucideIcon size={n}>` to `<Icon $size>`; rationalize the 10/11/13 outliers | icon sizing consistent |
| T-22 | F-13 (if approved): `box-sizing` reset + per-component visual audit | (deferred — see §6) |

**Phase 3 exit criteria.** Same verification gate. No additional user-visible changes beyond the polish.

### Why this order

- **Phase 1 unblocks every later phase** — tokens and primitives are the foundation; doing migrations first would just re-introduce the inline values when the tokens land.
- **Phase 2 is the visible improvement** — the card consolidation alone drops ~200 LOC and visibly unifies the design language.
- **Phase 3 is cleanup that benefits from the foundation** — `Icon` migration is a search-and-replace; `<Count>` is mechanical; the inlined `px` migration needs the spacing-token additions from Phase 1.

## §6 Open questions (for follow-up brainstorming)

These were surfaced by the audit but are **out of scope for this spec**. Each becomes its own follow-up spec when picked up:

1. **ADR-006 wording.** The recommended draft in `wiki/hot.md` is the implicit principle. Promote to a real ADR in this work (F-14)? Or keep it as a wiki note?
2. **`Avatar` motion.** Should `<Avatar>` carry `initial`/`animate` props (so `MemberChipModern`'s entry animation is co-located) or stay pure presentational with motion added by a `MotionedAvatar` wrapper? Recommendation: pure presentational; the `MotionWrapper` pattern in `shared/ui/MotionWrapper` is the established way to add motion.
3. **`box-sizing` reset (F-13).** Keep the status quo (no global reset, audit per call site) or add `*, *::before, *::after { box-sizing: border-box }` to `globalStyle` after a thorough call-site audit? Recommendation: status quo. The cost-benefit is unclear until a second nested-card pattern actually needs it.
4. **`ModernEmptyState` fate.** Delete outright (Phase 2 plan) or refactor to wrap the shared `EmptyState` and re-export? Recommendation: delete — the shared primitive can absorb its API.
5. **`MotionWrapper` `MotionSpan` vs the new `Avatar` `motion` props.** The `MotionWrapper` is the established motion primitive; the new primitives should compose with it, not import `motion` directly. Confirm in code review that no new primitive does its own `motion` import.
6. **Theme tokens `shadow.card` vs reusing `shadow.sm`.** Is "card" a meaningful semantic distinction, or is "sm/md/lg" enough? Recommendation: add `shadow.card` (alias of `shadow.sm`) and `shadow.cardHover` (alias of `shadow.md`) — the named alias communicates intent and makes future divergence a one-line change.

## §7 References

- [[Concept: Design System]] — the tokens these primitives consume
- [[Concept: OKLCH Color Space]] — color authoring rules
- [[Concept: Inter Font Stack]] — typography rules
- [[ADR-001: Direction 7 Design]] — the chosen design language
- [[ADR-002: FSD Architecture]] — layer rules
- [[ADR-004: Motion Wrapper Consolidation]] — motion primitive
- [[ADR-006: Presentational components own no visual containers]] — *to be created in Phase 1 (F-14)*
- [[Components Index]] — the `shared/ui` library
- [[Hot Cache]] — most recent context (2026-06-10: button disabled-cascade fix, recent-spins overflow fix)
- `src/shared/styles/config/colors.ts` — current token surface
- `src/shared/styles/config/{light,dark}.ts` — current shadow map
- `src/shared/ui/index.ts` — current primitive barrel

## §8 Changelog

- **2026-06-10 v1 (this document).** Initial audit. 12 themes, 14 findings, 3-phase roadmap. Authored by the `superpowers:brainstorming` skill in response to the user request "Analyze project to planning UX/UI and consistency improvement and design reusable unit components to align with design system."
- **2026-06-10 v1.1 (post-review).** Three count drifts corrected after re-running the audit grep commands: Avatar inline copies 14→15, focus-visible call sites 12→11, lucide-react distinct sizes 11→10. ADR-005 renumbered to ADR-006 (the existing `005-modern-path-replaces-legacy-ui.md` was already on disk; the new decision is the next slot). §2 method section updated to reflect the actual ADR numbering (002/004/005, not 002/003/004).
