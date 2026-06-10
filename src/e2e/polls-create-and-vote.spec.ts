import { test, expect, type Page, type BrowserContext } from '@playwright/test'

const fillCreateForm = async (page: Page) => {
  await page.getByLabel('Question').fill('Which design wins?')
  await page.getByLabel(/^Option 1$/).fill('A')
  await page.getByLabel(/^Option 2$/).fill('B')
  // No voter list to fill in v2
  await page.getByLabel('Your name').fill('Alice')
}

test('create a poll, vote, see live result, end-now', async ({ page, context }) => {
  await page.goto('/polls')
  await expect(page.getByText(/No polls yet/)).toBeVisible()

  await page.getByRole('link', { name: /New poll/ }).click()
  await fillCreateForm(page)
  await page.getByRole('button', { name: /Create poll/ }).click()
  await page.waitForURL(/\/polls\/[A-Za-z0-9]+$/)

  // Vote as this device (no "Voting as" selector in v2)
  await page.getByRole('radio', { name: 'B' }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()

  await expect(page.getByText(/You voted: B/)).toBeVisible()
  await expect(page.getByLabel('B, 1 vote, 100 percent, leading')).toBeVisible()

  // Second context votes for A — first context should see the update live
  const ctx2: BrowserContext = await context.browser()!.newContext()
  const page2 = await ctx2.newPage()
  await page2.goto(page.url())
  await page2.getByRole('radio', { name: 'A' }).click()
  await page2.getByRole('button', { name: 'Vote', exact: true }).click()

  await expect(page.getByText('2 voted')).toBeVisible({ timeout: 5000 })
  await expect(page.getByLabel('A, 1 vote, 50 percent')).toBeVisible()

  // End now (creator)
  await page.getByRole('button', { name: 'End now' }).click()
  await page
    .getByRole('dialog', { name: /End this poll now\?/i })
    .getByRole('button', { name: 'End now' })
    .click()

  await expect(page.getByText('Closed').first()).toBeVisible()
  await expect(page2.getByText('Closed').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vote', exact: true })).toBeDisabled()
  await expect(page2.getByRole('button', { name: 'Vote', exact: true })).toBeDisabled()

  await ctx2.close()
})
