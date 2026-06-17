# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: polls-navigation.spec.ts >> empty state on first visit
- Location: src/e2e/polls-navigation.spec.ts:3:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/No polls yet/)
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByText(/No polls yet/)

```

```yaml
- banner:
  - button "Go to home": Internal Hub
  - tablist "Primary":
    - tab "Rooms"
    - tab "Polls" [selected]
  - button "Switch to dark mode"
- main:
  - heading "Polls" [level=1]
  - region "Closed":
    - heading "Closed" [level=2]
    - 'link "Open poll: Which design wins?"':
      - /url: /polls/QMMANUtjhaKvy7GsNvte
      - heading "Which design wins?" [level=3]
      - 'status "Poll status: Closed"': Closed
      - text: 2 votes Closed Jun 11, 12:19 AM
    - 'link "Open poll: Which design wins?"':
      - /url: /polls/7uzorjyoXsiFsHJdBBn1
      - heading "Which design wins?" [level=3]
      - 'status "Poll status: Closed"': Closed
      - text: 2 votes Closed Jun 11, 12:17 AM
    - 'link "Open poll: Which design wins?"':
      - /url: /polls/sePpNs9nZZ93nh0ev8PC
      - heading "Which design wins?" [level=3]
      - 'status "Poll status: Closed"': Closed
      - text: 2 votes Closed Jun 11, 12:16 AM
    - 'link "Open poll: Which design wins?"':
      - /url: /polls/spoIPp32i4WpWyxpDQ7t
      - heading "Which design wins?" [level=3]
      - 'status "Poll status: Closed"': Closed
      - text: 2 votes Closed Jun 11, 12:12 AM
  - link "Create a new poll":
    - /url: /polls/new
    - text: + New poll
  - status
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test('empty state on first visit', async ({ page }) => {
  4  |   await page.goto('/polls')
  5  |   await expect(page.getByRole('heading', { name: 'Polls', level: 1 })).toBeVisible()
> 6  |   await expect(page.getByText(/No polls yet/)).toBeVisible()
     |                                                ^ Error: expect(locator).toBeVisible() failed
  7  |   await expect(page.getByRole('link', { name: /New poll/ })).toBeVisible()
  8  | })
  9  | 
  10 | test('"New poll" CTA navigates from /polls to /polls/new', async ({ page }) => {
  11 |   await page.goto('/polls')
  12 |   await page.getByRole('link', { name: /New poll/ }).click()
  13 |   await page.waitForURL('**/polls/new')
  14 |   await expect(page.getByRole('heading', { name: 'New poll', level: 1 })).toBeVisible()
  15 | })
  16 | 
  17 | test('"← Polls" back link from /polls/new returns to /polls', async ({ page }) => {
  18 |   await page.goto('/polls/new')
  19 |   await page.getByRole('link', { name: /Back to polls/ }).click()
  20 |   await page.waitForURL(/\/polls$/)
  21 |   await expect(page.getByRole('heading', { name: 'Polls', level: 1 })).toBeVisible()
  22 | })
  23 | 
  24 | test('Polls nav tab is active when on /polls', async ({ page }) => {
  25 |   await page.goto('/polls')
  26 |   const pollsTab = page.getByRole('tab', { name: 'Polls' })
  27 |   await expect(pollsTab).toHaveAttribute('aria-selected', 'true')
  28 | })
  29 | 
  30 | test('clicking the Rooms nav tab navigates to /', async ({ page }) => {
  31 |   await page.goto('/polls')
  32 |   await page.getByRole('tab', { name: 'Rooms' }).click()
  33 |   await page.waitForURL(/\/$/)
  34 |   // The Rooms page is the existing Home page; we just verify navigation happened.
  35 | })
  36 | 
  37 | test('invalid poll ID shows a "not found" empty state', async ({ page }) => {
  38 |   await page.goto('/polls/this-id-does-not-exist')
  39 |   // The implementation surfaces a "Poll not found" message in an EmptyState card.
  40 |   // We don't assert exact copy (project may have variations); just that the page
  41 |   // does not render a question, voting controls, or results.
  42 |   await expect(page.getByRole('radio', { name: 'A' })).toHaveCount(0)
  43 |   await expect(page.getByRole('radio', { name: 'Yes' })).toHaveCount(0)
  44 |   await expect(page.getByText(/Question is required/)).toHaveCount(0)
  45 | })
  46 | 
```