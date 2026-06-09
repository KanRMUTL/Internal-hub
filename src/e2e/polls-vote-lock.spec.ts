import { test, expect, type Page } from '@playwright/test'

/**
 * Helper: create a fresh 3-option, 3-voter poll and land on the detail page.
 */
const createFreshPoll = async (page: Page): Promise<string> => {
  await page.goto('/polls/new')
  await page.getByLabel('Question').fill('Vote lock test?')
  await page.getByLabel(/^Option 1$/).fill('A')
  await page.getByLabel(/^Option 2$/).fill('B')
  await page.getByLabel(/^Option 3$/).fill('C')
  await page.getByLabel(/^Voter 1$/).fill('Alice')
  await page.getByLabel(/^Voter 2$/).fill('Bob')
  await page.getByLabel(/^Voter 3$/).fill('Cara')
  await page.getByLabel('Your name').fill('Alice')
  await page.getByRole('button', { name: /Create poll/ }).click()
  await page.waitForURL(/\/polls\/[A-Za-z0-9]+$/)
  return page.url()
}

test('after voting, "You voted: B" appears and the Vote button is disabled', async ({ page }) => {
  await createFreshPoll(page)
  await page.getByLabel('Voting as').selectOption({ label: 'Alice' })
  await page.getByRole('radio', { name: 'B' }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()
  await expect(page.getByText(/You voted: B/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vote', exact: true })).toBeDisabled()
})

test('after voting, other option tiles become disabled (cannot change vote)', async ({ page }) => {
  await createFreshPoll(page)
  await page.getByLabel('Voting as').selectOption({ label: 'Alice' })
  await page.getByRole('radio', { name: 'B' }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()
  // A and C should both be disabled after voting (per useCastVote's "already voted" guard).
  await expect(page.getByRole('radio', { name: 'A' })).toBeDisabled()
  await expect(page.getByRole('radio', { name: 'C' })).toBeDisabled()
  // B remains the "your vote" — the readout is shown, but the tile itself is also disabled.
  await expect(page.getByRole('radio', { name: 'B' })).toBeDisabled()
})

test('switching "Voting as" to a voter who has not voted clears the lock', async ({ page }) => {
  await createFreshPoll(page)
  // Alice votes for B
  await page.getByLabel('Voting as').selectOption({ label: 'Alice' })
  await page.getByRole('radio', { name: 'B' }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()
  await expect(page.getByText(/You voted: B/)).toBeVisible()
  // Switch to Bob (who has not voted) — the lock must clear so Bob can vote.
  await page.getByLabel('Voting as').selectOption({ label: 'Bob' })
  await expect(page.getByText(/You voted:/)).not.toBeVisible()
  await expect(page.getByRole('button', { name: 'Vote', exact: true })).toBeEnabled()
  // Bob can now vote for A
  await page.getByRole('radio', { name: 'A' }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()
  await expect(page.getByText(/You voted: A/)).toBeVisible()
  await expect(page.getByText('1 of 3 voted')).toBeVisible()
})
