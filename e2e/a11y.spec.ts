import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// WCAG 2.2 AA on every screen, as the role that uses it. 2.2 AA includes 2.1 AA,
// the HHS Section 504 level. axe can't test every criterion, so DESIGN.md §9
// lists the ones to check by hand.
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

type Account = { role: string; accountId: string }

const NURSE: Account = { role: 'pd-nurse', accountId: 'j-alvarez' }
const MANAGER: Account = { role: 'clinic-manager', accountId: 'l-li' }
const TRANSITIONAL: Account = { role: 'transitional-care', accountId: 'j-kim' }
const PATIENT: Account = { role: 'patient', accountId: 'maria-g' }
const CARE_PARTNER: Account = { role: 'care-partner', accountId: 'j-burnham' }
const VANTIVE: Account = { role: 'vantive-supply-travel', accountId: 't-tharitimanont' }
const PRESENTER: Account = { role: 'presenter', accountId: 'presenter' }

/** Every screen, with the account that opens it. */
const SCREENS: { account: Account; paths: string[] }[] = [
  {
    account: NURSE,
    paths: [
      '/clinic',
      '/clinic/risk-list',
      '/clinic/new-patients',
      '/clinic/trips',
      '/clinic/messages',
      '/clinic/messages?patient=p-maria',
    ],
  },
  { account: MANAGER, paths: ['/clinic', '/clinic/escalations', '/clinic/risk-list'] },
  { account: TRANSITIONAL, paths: ['/clinic', '/clinic/messages'] },
  {
    account: PATIENT,
    paths: [
      '/patient',
      '/patient/supplies',
      '/patient/care-team',
      '/patient/messages',
      '/patient/sharing',
      '/patient/trip',
      '/patient/treatments',
    ],
  },
  {
    account: CARE_PARTNER,
    paths: ['/patient', '/patient/supplies', '/patient/care-team', '/patient/messages'],
  },
  { account: VANTIVE, paths: ['/vantive/travel-orders'] },
  { account: PRESENTER, paths: ['/under-the-hood'] },
]

/** Screens that can show their error state on purpose with ?state=error. */
const ERROR_STATES: { account: Account; path: string }[] = [
  { account: NURSE, path: '/clinic/risk-list' },
  { account: NURSE, path: '/clinic/messages' },
  { account: PATIENT, path: '/patient' },
  { account: PATIENT, path: '/patient/supplies' },
  { account: PATIENT, path: '/patient/care-team' },
  { account: PATIENT, path: '/patient/messages' },
  { account: PATIENT, path: '/patient/sharing' },
  { account: PATIENT, path: '/patient/trip' },
  { account: VANTIVE, path: '/vantive/travel-orders' },
  { account: PRESENTER, path: '/under-the-hood' },
]

/** Signs in by writing the demo session, the same state the sign-in buttons write. */
async function signIn(page: Page, { role, accountId }: Account, language: 'en' | 'es' = 'en') {
  await page.goto('/')
  await page.evaluate(
    ([role, accountId, language]) => {
      const key = 'pd-demo-session'
      const saved = JSON.parse(sessionStorage.getItem(key) ?? '{"state":{},"version":0}')
      saved.state = {
        ...saved.state,
        role,
        accountId,
        showPhases: false,
        releaseView: 'full',
        language,
      }
      sessionStorage.setItem(key, JSON.stringify(saved))
    },
    [role, accountId, language],
  )
}

/** Runs the demo clock forward from the presenter's controls, so lists have patients in them. */
async function runDemoNights(page: Page, nights: number) {
  await signIn(page, PRESENTER)
  await page.goto('/under-the-hood')
  const forward = page.getByRole('button', { name: 'Move forward one night' })
  for (let i = 0; i < nights; i++) await forward.click()
}

async function expectNoViolations(page: Page, path: string) {
  await page.goto(path)
  // Wait for the screen and its mock data, so the check sees content and not a skeleton.
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 20_000 })
  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze()
  // A real scan runs dozens of rules; a handful would mean the page never rendered.
  expect(results.passes.length).toBeGreaterThan(10)
  const found = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`,
  )
  expect(found, `WCAG 2.2 AA problems on ${path}`).toEqual([])
}

// Desktop in both themes, and a phone in the light theme: on a phone the patient
// panel becomes a dialog and MyPD's tab bar moves to the bottom.
const VIEWS = [
  { name: 'light theme', colorScheme: 'light', viewport: { width: 1280, height: 800 } },
  { name: 'dark theme', colorScheme: 'dark', viewport: { width: 1280, height: 800 } },
  { name: 'phone', colorScheme: 'light', viewport: { width: 390, height: 844 } },
] as const

test.describe('WCAG 2.2 AA', () => {
  for (const { name, colorScheme, viewport } of VIEWS) {
    test.describe(name, () => {
      test.use({ colorScheme, viewport })

      test('sign-in', async ({ page }) => {
        await expectNoViolations(page, '/')
        await page.getByRole('button', { name: 'Sign in as another patient' }).click()
        const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze()
        expect(results.violations.map((v) => v.id)).toEqual([])
      })

      for (const { account, paths } of SCREENS) {
        for (const path of paths) {
          test(`${account.role} ${path}`, async ({ page }) => {
            await signIn(page, account)
            await expectNoViolations(page, path)
          })
        }
      }

      // Lists and the patient panel only fill once the demo clock has run.
      test('with demo data: nurse list, patient panel and home', async ({ page }) => {
        await runDemoNights(page, 12)
        await signIn(page, NURSE)
        for (const path of [
          '/clinic',
          '/clinic/risk-list',
          '/clinic/risk-list?patient=p-maria',
          '/clinic/new-patients',
          '/clinic/trips',
        ]) {
          await expectNoViolations(page, path)
        }
      })

      test('with demo data: manager, escalations and the run log', async ({ page }) => {
        await runDemoNights(page, 12)
        await expectNoViolations(page, '/under-the-hood')
        await signIn(page, MANAGER)
        for (const path of ['/clinic', '/clinic/escalations']) {
          await expectNoViolations(page, path)
        }
      })

      for (const { account, path } of ERROR_STATES) {
        test(`error state ${path}`, async ({ page }) => {
          await signIn(page, account)
          await expectNoViolations(page, `${path}?state=error`)
        })
      }
    })
  }
})

// MyPD in Spanish, on a phone in both themes: Spanish runs longer, so this is where
// a label would overflow or a contrast pair would change. <html lang> must say "es"
// so screen readers pronounce it, and go back to "en" outside MyPD.
test.describe('WCAG 2.2 AA, MyPD in Spanish', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(colorScheme, () => {
      test.use({ colorScheme, viewport: { width: 390, height: 844 } })

      for (const { account, paths } of SCREENS.filter((s) =>
        s.account.role.match(/patient|care-partner/),
      )) {
        for (const path of paths) {
          test(`${account.role} ${path}`, async ({ page }) => {
            await signIn(page, account, 'es')
            await expectNoViolations(page, path)
            await expect(page.locator('html')).toHaveAttribute('lang', 'es')
            const width = await page.evaluate(() => document.documentElement.scrollWidth)
            expect(width, `sideways scroll on ${path}`).toBeLessThanOrEqual(390)
          })
        }
      }
    })
  }

  test('switching language, and staff screens stay English', async ({ page }) => {
    await signIn(page, PATIENT)
    await page.goto('/patient')
    await page.getByRole('button', { name: 'Ver en español' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Buenos días, Maria')
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await signIn(page, NURSE, 'es')
    await page.goto('/clinic')
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})
