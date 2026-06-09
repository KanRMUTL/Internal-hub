import { test, expect, type Page } from '@playwright/test'

/**
 * Helper: fill the form partially (leaves the named fields empty so the
 * matching validation rule triggers on submit).
 */
const fillWith = async (page: Page, partial: { question?: string; skipName?: boolean }) => {
  if (partial.question !== undefined) {
    await page.getByLabel('Question').fill(partial.question)
  }
  await page.getByLabel(/^Option 1$/).fill('A')
  await page.getByLabel(/^Option 2$/).fill('B')
  await page.getByLabel(/^Voter 1$/).fill('Alice')
  await page.getByLabel(/^Voter 2$/).fill('Bob')
  if (!partial.skipName) {
    await page.getByLabel('Your name').fill('Alice')
  }
}

test('empty form submit shows "Question is required"', async ({ page }) => {
  await page.goto('/polls/new')
  await page.getByRole('button', { name: /Create poll/ }).click()
  await expect(page.getByText(/Question is required/)).toBeVisible()
  // URL should NOT have changed — we never made it past submit validation.
  expect(page.url()).toContain('/polls/new')
})

test('form with everything except creator name shows "Your name is required"', async ({ page }) => {
  await page.goto('/polls/new')
  await fillWith(page, { question: 'Which design wins?', skipName: true })
  await page.getByRole('button', { name: /Create poll/ }).click()
  await expect(page.getByText(/Your name is required/)).toBeVisible()
  expect(page.url()).toContain('/polls/new')
})

test('valid form navigates to /polls/:id', async ({ page }) => {
  await page.goto('/polls/new')
  await fillWith(page, { question: 'Which design wins?' })
  await page.getByRole('button', { name: /Create poll/ }).click()
  await page.waitForURL(/\/polls\/[A-Za-z0-9]+$/)
})
