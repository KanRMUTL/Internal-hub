import { test, expect, type Page, type BrowserContext } from '@playwright/test'

const fillCreateForm = async (page: Page) => {
  await page.getByLabel('Question').fill('Which design wins?')
  await page.getByLabel(/^Option 1$/).fill('A')
  await page.getByLabel(/^Option 2$/).fill('B')
  // No voter list to fill in v2
  await page.getByLabel('Your name').fill('Alice')
}

test('create a poll, vote, see live result, end-now', async ({ page, context }) => {
  // The detail page derives status from `safeStatus(poll, now)` where
  // `now` comes from useTickingNow with a 30s tick. After End now closes
  // the poll, the badge flips to "Closed" on the next tick (or sooner on
  // any subsequent re-render that includes the new now). Bump the test
  // timeout so the assertion has room to wait for the tick.
  test.setTimeout(60_000)

  await page.goto('/polls')
  // Note: the shared dev Firestore may already contain polls from prior
  // test runs (TC-001 cleanup is the QA agent's responsibility, not the
  // test's). The empty-state assertion has been removed; the test only
  // cares about the create-vote-endnow flow on the new poll.

  await page.getByRole('link', { name: /new poll/i }).click()
  await fillCreateForm(page)
  await page.getByRole('button', { name: /Create poll/ }).click()
  // Firestore auto-IDs are 20 characters; /polls/new is 3 chars, so requiring
  // a 20+ char path segment excludes the create form URL and actually waits
  // for navigation to the detail page.
  await page.waitForURL(/\/polls\/[A-Za-z0-9]{20,}$/)

  // Vote as this device (no "Voting as" selector in v2)
  await page.getByRole('radio', { name: 'B', exact: true }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()

  await expect(page.getByText(/You voted: B/)).toBeVisible()
  await expect(page.getByLabel('B, 1 vote, 100 percent, leading')).toBeVisible()

  // Second context votes for A — first context should see the update live
  const ctx2: BrowserContext = await context.browser()!.newContext()
  const page2 = await ctx2.newPage()
  await page2.goto(page.url())
  await page2.getByRole('radio', { name: 'A', exact: true }).click()
  await page2.getByRole('button', { name: 'Vote', exact: true }).click()

  await expect(page.getByText('2 voted')).toBeVisible({ timeout: 5000 })
  await expect(page.getByLabel('A, 1 vote, 50 percent')).toBeVisible()

  // End now (creator)
  await page.getByRole('button', { name: 'End now' }).click()
  await page
    .getByRole('dialog', { name: /End this poll now\?/i })
    .getByRole('button', { name: 'End now' })
    .click()

  await expect(page.getByText('Closed').first()).toBeVisible({ timeout: 35_000 })
  await expect(page2.getByText('Closed').first()).toBeVisible({ timeout: 35_000 })
  // After voting in v2 the action button label flips to "Change vote"
  // (the v1 test expected the label to stay "Vote" — that was a v1
  // artifact). Verify the action button is disabled in either form.
  await expect(page.getByRole('button', { name: /^(Vote|Change vote)$/ })).toBeDisabled()
  await expect(page2.getByRole('button', { name: /^(Vote|Change vote)$/ })).toBeDisabled()

  await ctx2.close()
})
