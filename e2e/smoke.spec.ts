import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Smoke test: one press on a demo account routes to that role's area, a patient
// is kept out of the clinic, and the main screens meet WCAG 2.2 AA. The team extends this into the full demo journey.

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

// WCAG 2.2 AA, which includes 2.1 AA (the HHS Section 504 level). axe can't test
// every criterion, so DESIGN.md §9 lists the ones to check by hand.
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function expectNoViolations(page: Page) {
  // Wait for the screen and its mock data, so the check sees content and not a skeleton.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  await expect(page.getByText('Loading…')).toHaveCount(0)
  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze()
  // A real scan runs dozens of rules; a handful would mean the page never rendered.
  expect(results.passes.length).toBeGreaterThan(10)
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}

test('sign-in page meets WCAG 2.2 AA', async ({ page }) => {
  await page.goto('/')
  await expectNoViolations(page)
})

for (const path of ['/clinic', '/clinic/risk-list', '/clinic/messages']) {
  test(`nurse screen ${path} meets WCAG 2.2 AA`, async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /^Clinic PD nurse/ }).click()
    await page.goto(path)
    await expectNoViolations(page)
  })
}

for (const path of ['/patient', '/patient/care-team', '/patient/messages']) {
  test(`patient screen ${path} meets WCAG 2.2 AA`, async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /^Patient/ }).click()
    await page.goto(path)
    await expectNoViolations(page)
  })
}
