import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Smoke test: the two-step sign-in (pick a role, pick an account) routes to the
// role's area, a patient is kept out of the clinic, and the page has no serious
// accessibility problems. The team extends this into the full demo journey.

async function signInAs(page: Page, role: string, signInName: string) {
  await page.goto('/')
  await page.getByRole('radio', { name: role, exact: true }).check()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: signInName }).click()
}

test('sign in as a nurse lands in the clinic area', async ({ page }) => {
  await signInAs(page, 'Clinic PD nurse', 'Sign in as J. Alvarez')
  await expect(page).toHaveURL(/\/clinic/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('a patient cannot open the clinic area', async ({ page }) => {
  await signInAs(page, 'Patient', 'Sign in as Maria G.')
  await expect(page).toHaveURL(/\/patient/)
  await page.goto('/clinic')
  await expect(page).toHaveURL(/\/patient/)
})

test('sign-in page has no serious accessibility violations', async ({ page }) => {
  await page.goto('/')
  const results = await new AxeBuilder({ page }).analyze()
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
  expect(serious).toEqual([])
})
