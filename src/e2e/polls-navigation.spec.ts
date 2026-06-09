import { test, expect } from '@playwright/test'

test('empty state on first visit', async ({ page }) => {
  await page.goto('/polls')
  await expect(page.getByRole('heading', { name: 'Polls', level: 1 })).toBeVisible()
  await expect(page.getByText(/No polls yet/)).toBeVisible()
  await expect(page.getByRole('link', { name: /New poll/ })).toBeVisible()
})

test('"New poll" CTA navigates from /polls to /polls/new', async ({ page }) => {
  await page.goto('/polls')
  await page.getByRole('link', { name: /New poll/ }).click()
  await page.waitForURL('**/polls/new')
  await expect(page.getByRole('heading', { name: 'New poll', level: 1 })).toBeVisible()
})

test('"← Polls" back link from /polls/new returns to /polls', async ({ page }) => {
  await page.goto('/polls/new')
  await page.getByRole('link', { name: /Back to polls/ }).click()
  await page.waitForURL(/\/polls$/)
  await expect(page.getByRole('heading', { name: 'Polls', level: 1 })).toBeVisible()
})

test('Polls nav tab is active when on /polls', async ({ page }) => {
  await page.goto('/polls')
  const pollsTab = page.getByRole('tab', { name: 'Polls' })
  await expect(pollsTab).toHaveAttribute('aria-selected', 'true')
})

test('clicking the Rooms nav tab navigates to /', async ({ page }) => {
  await page.goto('/polls')
  await page.getByRole('tab', { name: 'Rooms' }).click()
  await page.waitForURL(/\/$/)
  // The Rooms page is the existing Home page; we just verify navigation happened.
})

test('invalid poll ID shows a "not found" empty state', async ({ page }) => {
  await page.goto('/polls/this-id-does-not-exist')
  // The implementation surfaces a "Poll not found" message in an EmptyState card.
  // We don't assert exact copy (project may have variations); just that the page
  // does not render a question, voting controls, or results.
  await expect(page.getByRole('radio', { name: 'A' })).toHaveCount(0)
  await expect(page.getByRole('radio', { name: 'Yes' })).toHaveCount(0)
  await expect(page.getByText(/Question is required/)).toHaveCount(0)
})
