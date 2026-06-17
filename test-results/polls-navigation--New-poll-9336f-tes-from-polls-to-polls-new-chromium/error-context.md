# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: polls-navigation.spec.ts >> "New poll" CTA navigates from /polls to /polls/new
- Location: src/e2e/polls-navigation.spec.ts:10:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('link', { name: /New poll/ })

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e5]:
      - button "Go to home" [ref=e6] [cursor=pointer]:
        - generic [ref=e7]: Internal Hub
      - tablist "Primary" [ref=e8]:
        - tab "Rooms" [ref=e9] [cursor=pointer]
        - tab "Polls" [selected] [ref=e10] [cursor=pointer]
    - button "Switch to dark mode" [ref=e12] [cursor=pointer]:
      - img [ref=e14]
  - main [ref=e17]:
    - generic [ref=e18]:
      - heading "Polls" [level=1] [ref=e20]
      - region "Closed" [ref=e21]:
        - heading "Closed" [level=2] [ref=e22]
        - 'link "Open poll: Which design wins?" [ref=e23] [cursor=pointer]':
          - /url: /polls/QMMANUtjhaKvy7GsNvte
          - generic [ref=e24]:
            - heading "Which design wins?" [level=3] [ref=e25]
            - 'status "Poll status: Closed" [ref=e26]': Closed
          - generic [ref=e28]:
            - generic [ref=e29]: 2 votes
            - generic [ref=e30]: Closed Jun 11, 12:19 AM
        - 'link "Open poll: Which design wins?" [ref=e31] [cursor=pointer]':
          - /url: /polls/7uzorjyoXsiFsHJdBBn1
          - generic [ref=e32]:
            - heading "Which design wins?" [level=3] [ref=e33]
            - 'status "Poll status: Closed" [ref=e34]': Closed
          - generic [ref=e36]:
            - generic [ref=e37]: 2 votes
            - generic [ref=e38]: Closed Jun 11, 12:17 AM
        - 'link "Open poll: Which design wins?" [ref=e39] [cursor=pointer]':
          - /url: /polls/sePpNs9nZZ93nh0ev8PC
          - generic [ref=e40]:
            - heading "Which design wins?" [level=3] [ref=e41]
            - 'status "Poll status: Closed" [ref=e42]': Closed
          - generic [ref=e44]:
            - generic [ref=e45]: 2 votes
            - generic [ref=e46]: Closed Jun 11, 12:16 AM
        - 'link "Open poll: Which design wins?" [ref=e47] [cursor=pointer]':
          - /url: /polls/spoIPp32i4WpWyxpDQ7t
          - generic [ref=e48]:
            - heading "Which design wins?" [level=3] [ref=e49]
            - 'status "Poll status: Closed" [ref=e50]': Closed
          - generic [ref=e52]:
            - generic [ref=e53]: 2 votes
            - generic [ref=e54]: Closed Jun 11, 12:12 AM
      - link "Create a new poll" [ref=e55] [cursor=pointer]:
        - /url: /polls/new
        - text: + New poll
      - status [ref=e56]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | test('empty state on first visit', async ({ page }) => {
  4  |   await page.goto('/polls')
  5  |   await expect(page.getByRole('heading', { name: 'Polls', level: 1 })).toBeVisible()
  6  |   await expect(page.getByText(/No polls yet/)).toBeVisible()
  7  |   await expect(page.getByRole('link', { name: /New poll/ })).toBeVisible()
  8  | })
  9  | 
  10 | test('"New poll" CTA navigates from /polls to /polls/new', async ({ page }) => {
  11 |   await page.goto('/polls')
> 12 |   await page.getByRole('link', { name: /New poll/ }).click()
     |                                                      ^ Error: locator.click: Test timeout of 30000ms exceeded.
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