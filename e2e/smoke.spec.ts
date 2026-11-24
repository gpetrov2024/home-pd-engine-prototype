import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Smoke test: sign-in page loads, a role routes to its area, and no serious
// accessibility problems. The team extends this into the full demo journey.

test('sign in as a nurse lands in the clinic area', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Clinic PD nurse' }).click()
  await expect(page).toHaveURL(/\/clinic/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('a patient cannot open the clinic area', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Patient', exact: true }).click()
  await page.goto('/clinic')
  await expect(page).toHaveURL(/\/patient/)
})

test('sign-in page has no serious accessibility violations', async ({ page }) => {
  await page.goto('/')
  const results = await new AxeBuilder({ page }).analyze()
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
  expect(serious).toEqual([])
})
