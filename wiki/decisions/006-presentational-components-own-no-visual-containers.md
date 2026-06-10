---
type: decision
id: ADR-006
status: accepted
date: 2026-06-10
deciders: [brainstorming-skill, design-system-audit]
tags: [adr, design-system, direction-7, fsd, shared-ui]
related:
  - "[[2026-06-10 UX/UI consistency audit]]" (the audit that surfaced this)
  - ADR-001 (Direction 7 Design — the design language this principle serves)
  - ADR-002 (FSD Architecture — presentational component = a shared/ui primitive)
  - ADR-005 (The Modern Path Replaces Legacy UI — the cross-feature UI consolidation that this decision generalizes)
---

# ADR-006: Presentational components own no visual containers

## Context

A 2026-06-10 audit of the `internal-hub` codebase ([[2026-06-10 UX/UI consistency audit]]) found that the "card" visual primitive — `background.surface` + 1px border + `borderRadius.lg/xl` + `transition: border-color` — is inlined in **15 files** across `src/features/`, `src/pages/`, and `src/shared/ui/`. `shared/ui/Card` exists but is not used as the canonical surface by any feature module. The repetition has already caused one production bug (the `FortuneHistoryListModern` 13px width overflow) and will continue to compound as the project grows.

The recommended draft in `wiki/hot.md` had been the implicit working principle for the Direction 7 work; this ADR ratifies it.

The cross-feature pattern is also already partially applied: ADR-005 retired the legacy member-management table UI and the legacy `LuckyModal` on the grounds that the modern surface was the path and the legacy surface was duplicative. ADR-006 is the generalization of that reasoning to the per-component layer — every primitive in `shared/ui/`, every `feature/ui/` component, every `entity/ui/` component, and every `widget/` block is subject to the same "one source of visual truth" rule.

## Decision

**Presentational components own no visual containers.** A feature/ui component (`src/features/*/ui/*.tsx`, `src/entities/*/ui/*.tsx`, primitive wrappers in `src/shared/ui/`) is responsible only for _what it renders_ — typography, layout, and content. _Visual surface_ properties (background, border, border-radius, box-shadow) belong to one of:

1. **The page or widget layer** (`src/pages/`, `src/widgets/`) — for one-off compositions (`HeroCard`, `SideCard` in `RoomPage`).
2. **The shared `Card` primitive** (`src/shared/ui/Card`) — for reusable surface variants. The primitive must grow `$variant: 'surface' | 'container' | 'inset'` so feature code can compose without rolling its own.

Specifically:

- `src/features/fortune/ui/FortuneHistoryListModern.Container` (deleted, replaced with a transparent `ScrollArea`) is the model — content returns a transparent region, the parent owns the card visual.
- The audit's Phase 2 task list (T-08 through T-13 in `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md`) is the concrete migration plan.

This decision does **not** apply to motion: `MotionWrapper` / `MotionSpan` is the established motion primitive (per [[ADR-004: Motion Wrapper Consolidation]]) and presentational components may compose with it. The decision is strictly about visual surface (background / border / shadow / radius / padding), not about transform/opacity.

## Consequences

**Positive.**

- One source of card visuals — changes propagate via the primitive, not a project-wide grep.
- Nested-card patterns become safe by default (no more 13px overflows).
- ADR-006 becomes the lens for new components: "is this visual surface or content?" — if surface, it goes in `Card` or the page, not the feature.
- Design-review agent (`.opencode/agents/design-reviewer.md`) gets a clear rule to enforce on PRs touching `src/shared/ui/`, `src/features/*/ui/`, `src/entities/*/ui/`, or `src/widgets/`.
- A 1-line change to the focus ring, border color, or shadow becomes a 1-line edit (after the Phase 1 mixin work).
- A future migration to `box-sizing: border-box` (currently deferred, see F-13) becomes safer because the surface ownership is already explicit.

**Negative.**

- `Card` primitive's API must grow to absorb the use cases — slight up-front cost (Phase 1 task T-08).
- Existing feature code needs a migration pass (the audit's Phase 2, ~10 tasks across T-08 through T-18). The migration is mechanical and reviewable per-task.
- Some inlined surfaces (e.g. `Layout.tsx:1`, `Modal.tsx:1`, `TextArea.tsx:1`) are arguably _not_ cards — they are inputs or layout shells. They use the same `border: 1px solid grey[100]` idiom but for non-card reasons. The migration will need to either (a) extend the variants to cover these cases, or (b) leave them as inline one-offs with a comment pointing at ADR-006.

**Neutral.**

- The `box-sizing: content-box` decision (per `wiki/hot.md` "Project-wide hygiene") is unaffected — ADR-006 works with the current default. A future `box-sizing: border-box` reset is a separate concern (the audit's F-13 / T-22).
- The motion system (`MotionWrapper`, `MotionSpan`) is unaffected — presentational components may still compose with motion.
- The `Layout` and `LayoutSection` primitives (in `src/shared/ui/Layout/`) are the page/widget layer; they may own surface styling and continue to do so.

## Implementation

The plan `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` ratifies this ADR as Task T-01; the migration executes in Phase 2 (Tasks T-08 through T-18).

## Out of scope (deferred to follow-up specs)

- **`box-sizing: border-box` global reset** (audit F-13 / T-22). Unrelated to ADR-006; recommended status quo.
- **Promoting `ModernEmptyState` (in `features/room-management`) to a wrapper** vs deletion. Audit F-10 says delete; ADR-006 is silent.
- **Whether `<Avatar>` carries `motion` props directly** vs staying pure presentational. The audit's §6 open question #2.

## References

- [[2026-06-10 UX/UI consistency audit]] — the audit that surfaced the need
- [[ADR-001: Direction 7 Design]] — the design language this principle serves
- [[ADR-002: FSD Architecture]] — FSD layer conventions (presentational = `shared/ui` or `feature/ui`)
- [[ADR-004: Motion Wrapper Consolidation]] — the motion rationale; ADR-006 is the parallel decision for visual surface
- [[ADR-005: The Modern Path Replaces Legacy UI]] — the cross-feature UI consolidation that this decision generalizes to the per-component layer
- `wiki/hot.md` — the "Recent Spins width-overflow fix" entry that demonstrated the need
- `src/shared/ui/Card/Card.tsx` — the primitive that will absorb the variants
- `docs/superpowers/specs/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` — full audit
- `docs/superpowers/plans/2026-06-10-ux-ui-consistency-audit-and-roadmap.md` — implementation plan
