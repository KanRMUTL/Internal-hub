import { test, expect, type Page, type BrowserContext } from '@playwright/test'

const fillCreateForm = async (page: Page) => {
  await page.getByLabel('Question').fill('Which design wins?')
  await page.getByLabel(/^Option 1$/).fill('A')
  await page.getByLabel(/^Option 2$/).fill('B')
  await page.getByLabel(/^Voter 1$/).fill('Alice')
  await page.getByLabel(/^Voter 2$/).fill('Bob')
  await page.getByLabel('Your name').fill('Alice')
}

test('create a poll, vote, see live result, end-now', async ({ page, context }) => {
  // 1. Land on /polls, see empty state
  await page.goto('/polls')
  await expect(page.getByText(/No polls yet/)).toBeVisible()

  // 2. Click the CTA
  await page.getByRole('link', { name: /New poll/ }).click()

  // 3. Fill the form (transparent + 1h default)
  await fillCreateForm(page)

  // 4. Submit, land on /polls/:id
  await page.getByRole('button', { name: /Create poll/ }).click()
  await page.waitForURL(/\/polls\/[A-Za-z0-9]+$/)

  // 5. Vote as Alice for B
  await page.getByLabel('Voting as').selectOption({ label: 'Bob' }) // pick Bob first to confirm swap
  await page.getByLabel('Voting as').selectOption({ label: 'Alice' })
  await page.getByRole('radio', { name: 'B' }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()

  // 6. Result shows B = 1
  await expect(page.getByText('1 of 2 voted')).toBeVisible()
  await expect(page.getByLabel('B, 1 vote, 100 percent, leading')).toBeVisible()

  // 7. Open a second context, vote as Bob for A
  const ctx2: BrowserContext = await context.browser()!.newContext()
  const page2 = await ctx2.newPage()
  await page2.goto(page.url())
  await page2.getByLabel('Voting as').selectOption({ label: 'Bob' })
  await page2.getByRole('radio', { name: 'A' }).click()
  await page2.getByRole('button', { name: 'Vote', exact: true }).click()

  // 8. First page sees the result update without a refresh
  await expect(page.getByText('2 of 2 voted')).toBeVisible({ timeout: 5000 })
  await expect(page.getByLabel('A, 1 vote, 50 percent')).toBeVisible()

  // 9. End now (creator). Scope the confirm click to the dialog so it does
  //    not ambiguous-match the trigger button on the page.
  await page.getByRole('button', { name: 'End now' }).click()
  await page
    .getByRole('dialog', { name: /End this poll now\?/i })
    .getByRole('button', { name: 'End now' })
    .click()

  // 10. Both contexts show Closed
  await expect(page.getByText('Closed').first()).toBeVisible()
  await expect(page2.getByText('Closed').first()).toBeVisible()

  // 11. Vote button is disabled in both
  await expect(page.getByRole('button', { name: 'Vote', exact: true })).toBeDisabled()
  await expect(page2.getByRole('button', { name: 'Vote', exact: true })).toBeDisabled()

  await ctx2.close()
})
