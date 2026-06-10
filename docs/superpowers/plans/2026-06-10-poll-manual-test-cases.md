# Poll Feature Manual Test Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to execute this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Each "task" below is a TEST CASE that the executing AI agent runs via Chrome DevTools MCP.

**Goal:** Cover the v2 poll feature's happy paths, edge cases, and a11y behaviors with reproducible manual tests that an AI QA agent can execute via Chrome DevTools MCP and report on.

**Architecture:** Each test case is a self-contained block with: a unique ID, pre-conditions, step-by-step Chrome DevTools MCP commands, expected DOM/console results, and pass/fail criteria. The plan is organized into 7 phases (Setup, Empty State, Create Form, Vote Flow, Visibility Branching, End-Now + Lifecycle, Navigation + a11y). Tests are written to be IDEMPOTENT — each can be re-run after `localStorage.clear()` and re-creating its required data.

**Tech Stack:**
- App: React 19 + Vite dev server (`yarn dev` on port 5173)
- Test driver: Chrome DevTools MCP (`mcp__chrome-devtools__*` tools — `navigate_page`, `take_snapshot`, `click`, `fill`, `evaluate_script`, `list_console_messages`, `take_screenshot`, `list_network_requests`)
- Browser: Chromium
- Storage: Firestore emulator or live dev project at `internal-hub-1b94e`; localStorage in the browser context

**Pre-flight (run before ANY test case):**

- [ ] Boot dev server: `yarn dev` (background) → wait for "ready in Nms" → confirm `http://localhost:5173/` returns 200
- [ ] Open a Chrome page: `mcp__chrome-devtools__new_page(url="http://localhost:5173/polls")`
- [ ] Clear localStorage and reload: `mcp__chrome-devtools__evaluate_script(function="() => { localStorage.clear(); return 'cleared'; }")` then `mcp__chrome-devtools__navigate_page(type="reload")`
- [ ] Verify clean state: `mcp__chrome-devtools__take_snapshot` should show the empty state ("No polls yet")

**Test execution pattern (for every test case):**

1. Read the pre-conditions. If the test needs pre-created data, run the prior test cases first to set it up.
2. Run the steps in order. Use `take_snapshot` after every navigation/click/fill to capture the resulting DOM.
3. After each interaction, check `list_console_messages` for errors (pre-existing React Router future-flag warnings are noise; anything else is a real error).
4. Compare the actual DOM against the expected results. If anything differs, mark the test as FAIL with a one-line note of what differed.
5. Use `take_screenshot` to capture visual evidence at the test's "hero" moment.
6. At the end of the test, navigate back to `/polls` (or use `evaluate_script` to clear localStorage) to reset state for the next test.

**Reporting convention:**

- After each test case, emit a single line: `[PASS] TC-XXX — <title>` or `[FAIL] TC-XXX — <title> — <one-line reason>`.
- At the end of the session, aggregate into: `Tests: X passed, Y failed. Failed: TC-XXX, TC-YYY — brief reason each.`
- Save a session log at `wiki/qa/poll-manual-<YYYY-MM-DD>.md` with all results + screenshots referenced.

---

## Phase 1 — Empty State (1 test)

### TC-001: Empty state on /polls (fresh)

**Pre-conditions:** Pre-flight completed; localStorage is clear; no polls exist in Firestore (or you've confirmed the prior session's data is gone).

**Steps:**
1. `mcp__chrome-devtools__navigate_page(type="url", url="http://localhost:5173/polls")`

**Expected results:**
- Page URL is `http://localhost:5173/polls`
- DOM has: `<h1>Polls</h1>`, the empty-state copy "No polls yet" + "Create your first one to start a vote.", and a floating `+ New poll` link
- The Polls tab in the nav has `aria-selected="true"`; the Rooms tab does not
- Console: no errors (only the pre-existing React Router future-flag warnings)
- Screenshot: `.raw/poll-mt-tc001-empty.png` shows a centered empty state

**Pass criteria:** all of the above match.

---

## Phase 2 — Create Form (6 tests)

### TC-002: Create poll — single choice, immediate start, duration end, live visibility

**Pre-conditions:** TC-001 passed (page is at /polls in clean state).

**Steps:**
1. Click the `+ New poll` link.
2. Verify the form rendered: `Question` field auto-focused, 2 option rows, defaults to `Single choice`, `Live` visibility, `Vote inmediatamente` start, `After 1 day 0 hours` end, `Your name` field.
3. Type `Bug repro poll` into the Question field.
4. Type `Yes` into Option 1; `No` into Option 2.
5. Type `Alice` into Your name.
6. Click `Create poll`.
7. Verify URL changed to `http://localhost:5173/polls/<id>` (random Firestore id).

**Expected results:**
- URL is `/polls/{some-id}`
- DOM: status badge "OPEN", question "Bug repro poll", 2 radios (Yes/No), display name field pre-filled with "Alice"
- Console: no errors
- `list_network_requests` shows a successful POST (status 200) to Firestore

**Pass criteria:** URL navigated, OPEN status, 2 radios rendered, no console errors.

---

### TC-003: Remove button uses danger variant

**Pre-conditions:** On /polls/new with 2 option rows.

**Steps:**
1. `mcp__chrome-devtools__evaluate_script(function="() => { const btns = Array.from(document.querySelectorAll('button')).filter(b => b.getAttribute('aria-label')?.startsWith('Remove option')); return btns.map(b => ({ ariaLabel: b.getAttribute('aria-label'), color: getComputedStyle(b).color })); }")`

**Expected results:**
- Returned array has 2 entries (one per option row)
- Each button's `color` is the project's `danger` color (an OKLCH red, NOT the project's neutral `grey` color)
- Compare: `getComputedStyle(document.querySelector('button.bg-secondary, button[type=button]'))` would return a neutral color; the Remove buttons should NOT match that neutral

**Pass criteria:** Remove buttons are danger-colored, not neutral.

---

### TC-004: Create poll — multi-choice

**Pre-conditions:** On /polls/new.

**Steps:**
1. Click the `Multiple choice` radio card.
2. Type `Multi test` in Question.
3. Type `Apple` in Option 1, `Banana` in Option 2, click `+ Add option`, type `Cherry` in Option 3.
4. Click `Create poll`.

**Expected results:**
- URL is `/polls/{id}`
- On the detail page, the role of the option list is `group` (not `radiogroup`); the accessible name is "Poll options (multi-choice)"
- Each option renders as a `<input type="checkbox">` (not radio)
- Picking two options and clicking Vote → "You voted: Apple, Cherry" (joined with `, `)

**Pass criteria:** multi-choice UI rendered, partial selection works, vote recorded with multi optionIds.

---

### TC-005: Create poll — visibility = after-vote

**Pre-conditions:** On /polls/new.

**Steps:**
1. Fill Question, Option 1, Option 2, Your name.
2. Click the `After vote` visibility card.
3. Confirm "Show who voted" checkbox is enabled and stays checked.
4. Click `Create poll`.
5. Try to vote. Observe the results column BEFORE voting.
6. Vote.
7. Observe the results column AFTER voting.

**Expected results:**
- Before voting: results column shows the "Vote to see results" soft empty state (with `role="status"` for screen reader announcement). No bars, no counts, no voter names.
- After voting: results column shows full bars + counts. (Optional: "Show who voted" controls whether names appear next to options; default is on so names should appear.)

**Pass criteria:** results hidden before vote, full after vote.

---

### TC-006: Create poll — visibility = hidden

**Pre-conditions:** On /polls/new.

**Steps:**
1. Fill Question, Option 1, Option 2, Your name.
2. Click the `Hidden` visibility card.
3. Verify "Show who voted" checkbox becomes disabled (the "Hidden polls don't show results…" helper text appears).
4. Click `Create poll`.
5. Try to vote. Observe the results column.

**Expected results:**
- "Show who voted" checkbox is disabled with the helper text "Hidden polls don't show results…"
- After voting, the results column shows "Results are hidden" (not bars)
- No voter names visible anywhere
- The "X voted" footer is NOT shown (results are hidden entirely; you only see your own vote confirmation)

**Pass criteria:** Show-who-voted disabled with helper, results column shows the "hidden" empty state.

---

### TC-007: Create poll — visibility = after-close, then End-now

**Pre-conditions:** On /polls/new.

**Steps:**
1. Fill Question, Option 1, Option 2, Your name. Pick `After close` visibility.
2. Click `Create poll`.
3. On the detail page, observe the results column — should show "Results will appear when the poll closes" (status: OPEN).
4. As creator (Your name = "Alice"), click `End now` → confirm modal → click `End now` again.
5. After the close, observe the results column.

**Expected results:**
- Before End-now: results column shows "Results will appear when the poll closes" empty state, status badge OPEN.
- Confirm modal opens with title "End this poll now?" and body "No more votes will be accepted. This can't be undone.".
- After End-now: status badge flips to CLOSED, "End now" button disappears, results column now shows full bars + counts.

**Pass criteria:** after-close visibility respects the open→closed transition; End-now modal works; status flips immediately.

---

## Phase 3 — Vote Flow (3 tests)

### TC-008: Single-choice vote locks after submission

**Pre-conditions:** On the detail page of a single-choice poll created in TC-002 or similar (status OPEN, current device has not voted).

**Steps:**
1. Pick the first option.
2. Verify the Vote button is enabled.
3. Click Vote.
4. Observe the UI.
5. Try to click the OTHER option radio.

**Expected results:**
- "You voted: <first option label>" appears below the button.
- Vote button changes to "Change vote" (label only, still disabled until a new option is picked).
- All option radios are now disabled.
- Clicking the other option does NOT change the selection.

**Pass criteria:** read-only lock state after voting; re-selection requires explicit "Change vote" affordance.

---

### TC-009: Re-vote is allowed

**Pre-conditions:** The same device has just voted (TC-008 passed).

**Steps:**
1. Click any of the (currently disabled) option radios.
2. The radio should NOT become enabled just from clicking. (Per the implementation, the radios stay disabled until the user makes a "Change vote" gesture, which is "click any option while a vote exists".)
3. Click the radio for the second option.
4. Verify the second option is now selected and the first is deselected.
5. Click the Vote button (label "Change vote").

**Expected results:**
- After clicking the second option, the Vote button becomes enabled.
- After clicking Vote (Change vote), the live results column updates: previous option's count decreases by 1, new option's count increases by 1.
- Live region announces "Vote updated".
- "You voted: <new option label>" appears.

**Pass criteria:** re-vote works; the Firestore doc is overwritten (idempotent); results update in real-time.

---

### TC-010: Display name persistence across polls

**Pre-conditions:** On the detail page of any poll. localStorage cleared beforehand.

**Steps:**
1. Type `Bob` into the Display name field.
2. Navigate to a different poll's detail page (e.g., the next URL in the list).
3. Observe the Display name field on the new page.

**Expected results:**
- The Display name field on the new page is pre-filled with `Bob`.
- Voting on the new page writes `displayName: "Bob"` to the vote doc (verify via `list_network_requests` for a write to `polls/{id}/votes/...` — the request body should include `"displayName":"Bob"`).

**Pass criteria:** display name persists across pages (per-device localStorage); vote records include the display name.

---

## Phase 4 — End-Now + Lifecycle (2 tests)

### TC-011: End-now is creator-only

**Pre-conditions:** A poll created by `Alice` (Your name = "Alice"). Currently OPEN.

**Steps:**
1. Verify the "End now" button is visible.
2. `mcp__chrome-devtools__evaluate_script(function="() => { localStorage.setItem('internal-hub/polls/displayName', 'Bob'); return 'set'; }")` (simulate a different voter on this device).
3. `mcp__chrome-devtools__navigate_page(type="reload")` (reload to pick up the new display name).
4. Look for the "End now" button.

**Expected results:**
- Before step 2: "End now" button is visible.
- After step 3: "End now" button is NOT visible. The display name field is pre-filled with "Bob", not "Alice".

**Pass criteria:** End-now honor-system: only the creator (by display name) can see it.

---

### TC-012: Scheduled poll — startAt in the future

**Pre-conditions:** On /polls/new.

**Steps:**
1. Fill Question, Option 1, Option 2, Your name.
2. Click the `Schedule for` start radio. A datetime-local input appears.
3. Set the start time to 1 hour from now (via `mcp__chrome-devtools__fill` with an appropriate ISO local format).
4. Click `Create poll`.

**Expected results:**
- Detail page shows status badge "SCHEDULED", "Starts soon" copy, "Starts in mm:ss" or "Starts at [time]" time copy.
- The vote column shows options, but all radios are disabled with Vote button title "Voting is not open" (or similar).

**Pass criteria:** poll correctly resolves to `scheduled` status; voting is locked.

---

## Phase 5 — Navigation + Layout (2 tests)

### TC-013: Nav tabs — Rooms / Polls active state

**Pre-conditions:** Pre-flight completed; at /polls.

**Steps:**
1. Verify Polls tab has `aria-selected="true"`.
2. `mcp__chrome-devtools__click(uid="<ROOMS_TAB_UID>")` (find it from `take_snapshot`).
3. Verify URL is `http://localhost:5173/`.
4. Verify Rooms tab now has `aria-selected="true"`, Polls tab does not.
5. Click Polls tab. Verify URL is back at `/polls` and Polls tab is `aria-selected="true"` again.

**Pass criteria:** nav tabs toggle `aria-selected` correctly.

---

### TC-014: NewPollPage form is centered

**Pre-conditions:** On /polls/new.

**Steps:**
1. `mcp__chrome-devtools__evaluate_script(function="() => { const main = document.querySelector('main'); return { boundingRect: main.getBoundingClientRect().toJSON(), computedMaxWidth: getComputedStyle(main).maxWidth, computedMargin: getComputedStyle(main).margin }; }")`

**Expected results:**
- `computedMaxWidth` is `640px`
- `boundingRect.width` is ≤ 640px (or the viewport width, whichever is smaller)
- `computedMargin` includes `auto` on left and right (computed value `auto 0px auto` or similar)

**Pass criteria:** form is centered at 640px max-width.

---

## Phase 6 — A11y (1 test)

### TC-015: Keyboard walk through the New Poll form

**Pre-conditions:** Pre-flight completed; at /polls/new.

**Steps:**
1. `mcp__chrome-devtools__evaluate_script(function="() => document.body.focus()")` to start focus from the top.
2. Press Tab repeatedly (count tabs to traverse the form). Record the focus order:
   - Question input
   - Single choice radio
   - Multiple choice radio
   - Option 1 input
   - Remove option 1 button (or skip if disabled)
   - Option 2 input
   - Remove option 2 button
   - + Add option button
   - Live visibility radio
   - After vote visibility radio
   - Hidden visibility radio
   - After close visibility radio
   - Show who voted checkbox
   - Vote inmediatamente start radio
   - Schedule for start radio
   - After N days M hours end radio
   - Duration days input
   - Duration hours input
   - On a specific date end radio
   - Your name input
   - Create poll button
3. Press Shift+Tab to reverse-walk, verify the focus order is the reverse.

**Expected results:**
- Every form control is reachable via Tab.
- Focus is visibly indicated (browser default focus ring or the project's `:focus-visible` styles).
- No focus traps (focus doesn't get stuck on any element).
- The "Remove" buttons are skipped when at minimum options (2) — they're disabled and `display: none` or `disabled={true}` (the actual button may still be tabbable; in the project's convention, disabled buttons are NOT tabbable — verify this).
- The "Show who voted" checkbox is skipped when disabled (Hidden visibility).

**Pass criteria:** full keyboard accessibility, no traps, sensible skip-when-disabled behavior.

---

## Phase 7 — Reset + Cleanup

### TC-016: Reset for next session

**Pre-conditions:** All other tests completed.

**Steps:**
1. `mcp__chrome-devtools__evaluate_script(function="() => { localStorage.clear(); return 'cleared'; }")`
2. `mcp__chrome-devtools__navigate_page(type="url", url="http://localhost:5173/polls")`
3. `mcp__chrome-devtools__take_screenshot(filePath=".raw/poll-mt-tc016-clean.png")`

**Expected results:**
- localStorage cleared.
- /polls shows the empty state (assuming you also deleted the test polls in Firestore, or you're OK with them sticking around — the plan doesn't dictate Firestore cleanup; if you want it, add a step here: `mcp__chrome-devtools__evaluate_script(function="async () => { const db = ...; const snap = await getDocs(collection(db, 'polls')); for (const d of snap.docs) await deleteDoc(d.ref); return 'deleted ' + snap.size; }")`).
- Screenshot saved.

**Pass criteria:** clean local state; empty list (or known-good list if Firestore wasn't reset).

---

## Self-Review

- **Spec coverage:** 15 test cases across 6 phases cover the v2 surface — empty state, the 6 create-form flows (basic, danger Remove, multi-choice, after-vote visibility, hidden visibility, after-close + end-now), 3 vote flows (single-choice lock, re-vote, display name persistence), 2 lifecycle tests (creator-only end-now, scheduled start), 2 navigation/layout tests, 1 a11y test, 1 reset. That's 15 explicit cases; combined with the per-step sub-assertions, the test surface is comprehensive.
- **No placeholders:** every step names the Chrome DevTools MCP call to make and the expected DOM/console result. No "TBD" or "fill in details".
- **Type consistency:** the test case shape is consistent throughout — each has ID, title, pre-conditions, steps, expected results, pass criteria.
- **Idempotency:** each test starts from a known state (TC-001 establishes the clean baseline; subsequent tests build on it). Tests can be re-run in any order if you reset the relevant state.
- **Scope check:** one test plan for one feature. No decomposition needed.

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2026-06-10-poll-manual-test-cases.md`. Two execution options:**

1. **Subagent-Driven (recommended)** — I dispatch a fresh subagent per phase (or per test case for finer granularity), review between phases, aggregate results into a single report at the end.

2. **Inline Execution** — I execute the test cases in this session using the Chrome DevTools MCP tools, batch tests by phase with checkpoints for review.

**Which approach?**
