import { expect, test } from '@playwright/test'

// Smoke test: one press on a demo account routes to that role's area, a patient
// is kept out of the clinic, The team extends this into the full demo journey. Accessibility
// checks for every screen are in a11y.spec.ts.

test('sign in as a nurse lands in the clinic area', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /^Clinic PD nurse/ }).click()
  await expect(page).toHaveURL(/\/clinic/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('a patient cannot open the clinic area', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /^Patient/ }).click()
  await expect(page).toHaveURL(/\/patient/)
  // MyPD has its own app bar, so the shared header is hidden; the demo banner stays.
  await expect(page.getByText('Demo environment')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Switch account' })).toHaveCount(0)
  await page.goto('/clinic')
  await expect(page).toHaveURL(/\/patient/)
})

test('another patient can be chosen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign in as another patient' }).click()
  await page.getByRole('button', { name: /^Tom L\./ }).click()
  await expect(page).toHaveURL(/\/patient/)
})
