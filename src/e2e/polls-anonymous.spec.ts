import { test, expect } from '@playwright/test'

test('anonymous poll hides the voter rail but keeps the count', async ({ page }) => {
  await page.goto('/polls/new')
  await page.getByLabel('Question').fill('Anonymous decision?')
  await page.getByLabel(/^Option 1$/).fill('Yes')
  await page.getByLabel(/^Option 2$/).fill('No')
  await page.getByLabel(/^Voter 1$/).fill('Alice')
  await page.getByLabel(/^Voter 2$/).fill('Bob')
  await page.getByLabel('Your name').fill('Alice')
  await page.getByLabel('Anonymous').check()
  await page.getByRole('button', { name: /Create poll/ }).click()
  await page.waitForURL(/\/polls\/[A-Za-z0-9]+$/)

  await page.getByLabel('Voting as').selectOption({ label: 'Alice' })
  await page.getByRole('radio', { name: 'Yes' }).click()
  await page.getByRole('button', { name: 'Vote', exact: true }).click()

  await expect(page.getByText('1 of 2 voted')).toBeVisible()
  await expect(page.getByLabel('Voters who picked Yes')).toHaveCount(0)
})
