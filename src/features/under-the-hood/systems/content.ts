import type { Phase } from '@/contracts/manifest'

/**
 * ON-SCREEN TEXT AND THE SYSTEMS MAP (owner: Davin, issue #40)
 *
 * Built from the Figma screen "Under the hood" (Grace's comment on #21). Every
 * Microsoft and Vantive system is named "(simulated)".
 */

export type SystemKey =
  | 'sharesource'
  | 'mypd'
  | 'jde'
  | 'pinpoint'
  | 'travel-club'
  | 'fabric'
  | 'azure-ml'
  | 'purview'
  | 'dynamics'
  | 'teams'
  | 'acs'
  | 'powerbi'
  | 'field-service'
  | 'nurse'
  | 'manager'
  | 'patient'
  | 'specialist'

export type ColumnKey = 'vantive' | 'microsoft-data' | 'microsoft-workflow' | 'people'

export const COLUMNS: { key: ColumnKey; title: string }[] = [
  { key: 'vantive', title: 'Vantive data' },
  { key: 'microsoft-data', title: 'Microsoft data and model' },
  { key: 'microsoft-workflow', title: 'Microsoft workflow' },
  { key: 'people', title: 'People who decide' },
]

/** Which person from the directory a "people" box shows. */
export type PersonSlot = 'pd-nurse' | 'clinic-manager' | 'vantive-supply-travel' | 'patient'

export interface SystemDef {
  key: SystemKey
  column: ColumnKey
  /** Fixed name for a system. People boxes take their name from the directory instead. */
  name?: string
  person?: PersonSlot
  /** What it does, in a few words. */
  role: string
  phase: Phase
  /** What the system does in the product, and what the demo does instead. */
  about: string
}

export const SYSTEMS: SystemDef[] = [
  {
    key: 'sharesource',
    column: 'vantive',
    name: 'Sharesource (simulated)',
    role: 'Nightly cycler data',
    phase: 'v1',
    about:
      'In the product, Sharesource sends each night’s data from every connected cycler. Here, a simulated version sends made-up nights for the demo patients.',
  },
  {
    key: 'mypd',
    column: 'vantive',
    name: 'MyPD (simulated)',
    role: 'Patient app',
    phase: 'phase2',
    about:
      'The patient and care partner app. After the pilot it carries reorders, trip requests and check-ins. Here, the patient screens of this demo stand in for it.',
  },
  {
    key: 'jde',
    column: 'vantive',
    name: 'JD Edwards (simulated)',
    role: 'Supply orders',
    phase: 'phase2',
    about:
      'Vantive’s order system. After the pilot, confirmed reorders and travel orders go here. The demo keeps orders in memory instead.',
  },
  {
    key: 'pinpoint',
    column: 'vantive',
    name: 'Pinpoint Delivery (simulated)',
    role: 'Delivery tracking',
    phase: 'phase2',
    about:
      'Tracks each delivery to the door. After the pilot, delivery updates come from here. The demo makes up delivery steps.',
  },
  {
    key: 'travel-club',
    column: 'vantive',
    name: 'Global Travel Club (simulated)',
    role: 'Travel orders',
    phase: 'phase2',
    about:
      'Vantive’s travel service. After the pilot, a trip request becomes a sized order that a specialist checks and sends. The demo’s Vantive console shows this.',
  },
  {
    key: 'fabric',
    column: 'microsoft-data',
    name: 'Fabric (simulated)',
    role: 'Read-only copy of the data',
    phase: 'v1',
    about:
      'Keeps a read-only copy (a mirror) of the cycler data for the engine, and stores what the nurse logs. In the demo, simulated data services play this part.',
  },
  {
    key: 'azure-ml',
    column: 'microsoft-data',
    name: 'Azure ML (simulated)',
    role: 'Scores and flags, with 3 reasons',
    phase: 'v1',
    about:
      'Scores every patient each night against their own baseline and gives the top 3 reasons. New patients get tighter thresholds, and a prescription change restarts the baseline. Here, simple rules in the browser stand in for the model.',
  },
  {
    key: 'purview',
    column: 'microsoft-data',
    name: 'Purview (simulated)',
    role: 'Consent and de-identification',
    phase: 'v1',
    about:
      'Checks consent before data flows, and removes names before the model learns from outcomes. When a patient withdraws consent, scoring stops. The demo shows this when a patient withdraws consent.',
  },
  {
    key: 'dynamics',
    column: 'microsoft-workflow',
    name: 'Dynamics 365 (simulated)',
    role: 'Nurse task and 5-day clock',
    phase: 'v1',
    about:
      'Turns each flag into a task with a suggested next step and a 5-day clock. A task still open after 5 days goes to the clinic manager. Here, the demo keeps the task list in memory.',
  },
  {
    key: 'teams',
    column: 'microsoft-workflow',
    name: 'Teams (simulated)',
    role: 'Morning notice to the nurse',
    phase: 'v1',
    about:
      'Sends the nurse one morning notice listing new flags, so nothing new is missed. Here, no message leaves the demo.',
  },
  {
    key: 'acs',
    column: 'microsoft-workflow',
    name: 'Azure Communication Services (simulated)',
    role: 'Messages and texts with the care team',
    phase: 'phase2',
    about:
      'Carries messages between MyPD and the nurse when a patient can’t take a call. A text only says a message is waiting, never what it says. Messages never feed the risk model. Here, messages stay in this demo and no text is sent.',
  },
  {
    key: 'powerbi',
    column: 'microsoft-workflow',
    name: 'Power BI (simulated)',
    role: 'Pilot measures for the manager',
    phase: 'v1',
    about:
      'Counts flags, contacts within 5 days, escalations and coded exits for the clinic manager. Here, the counts come from this demo’s simulated tasks only.',
  },
  {
    key: 'field-service',
    column: 'microsoft-workflow',
    name: 'Field Service (simulated)',
    role: 'Transitional care visits',
    phase: 'phase2',
    about:
      'Books home visits by the transitional care team for high-risk new patients. Planned for after the pilot.',
  },
  {
    key: 'nurse',
    column: 'people',
    person: 'pd-nurse',
    role: 'Calls and decides what to do next',
    phase: 'v1',
    about:
      'The engine suggests, the nurse decides. The nurse calls the patient, logs what was done and what happened, or dismisses the flag as not at risk with a reason.',
  },
  {
    key: 'manager',
    column: 'people',
    person: 'clinic-manager',
    role: 'Gets tasks still open at day 5',
    phase: 'v1',
    about:
      'The clinic manager gets any task still open after its 5 days, and a weekly summary of open flags for the team huddle.',
  },
  {
    key: 'patient',
    column: 'people',
    person: 'patient',
    role: 'Patient and care partner',
    phase: 'phase2',
    about:
      'After the pilot, the patient and care partner confirm reorders and plan trips in MyPD. The nurse can reach either one.',
  },
  {
    key: 'specialist',
    column: 'people',
    person: 'vantive-supply-travel',
    role: 'Checks and sends orders',
    phase: 'phase2',
    about:
      'The Vantive supply and travel specialist checks each travel order and sends it once the nurse has approved the trip.',
  },
]

/** The usual path one night takes, numbered before anything has run. */
export const NIGHT_PATH: SystemKey[] = [
  'sharesource',
  'fabric',
  'azure-ml',
  'dynamics',
  'teams',
  'nurse',
]

export const content = {
  title: 'Under the hood',
  intro: 'How the engine works, one step at a time.',
  clockLabel: 'Demo clock',
  moveForward: 'Move forward one night',
  runScenario: 'Run scenario',
  scenarioMenuLabel: 'Demo scenarios',
  reset: 'Reset demo',
  resetQuestion: 'Reset everything to the first day?',
  resetConfirm: 'Reset',
  cancel: 'Cancel',
  phaseLabels: 'Show phase labels',
  controlsLabel: 'Demo controls',
  mapTitle: 'How one night moves through the systems',
  mapIntro:
    'Six steps, in order, from the cycler at home to the nurse who decides. The numbers match “What just happened”.',
  pathLabel: 'The six steps of one night',
  allSystems: (n: number) => `All systems in the demo (${n} more)`,
  allSystemsIntro:
    'The other systems the scenarios use, and those that come after the v1 pilot (dashed).',
  stepControls: 'Step through the night',
  previousStep: 'Previous step',
  nextStep: 'Next step',
  showAllSteps: 'Show the whole night',
  replay: 'Replay',
  stepKeysHint: 'Arrow keys or a presentation clicker also move through the steps.',
  workingNow: 'Working now',
  feedbackTitle: 'When the nurse logs a call, the outcome goes back to Fabric (simulated).',
  feedbackBody: 'The model learns from it later, using de-identified data only.',
  stepsTitle: 'What just happened',
  stepsEmptyTitle: 'The first night has already run',
  stepsEmptyBody:
    'The demo opens the morning after it, so the nurse’s list is ready. Move forward one night, or run a scenario, to walk the next one through each system.',
  aboutPrefix: 'About',
  chooseSystem: 'Choose any system on the map to read about it.',
  loadingLabel: 'Loading the systems map',
  errorTitle: 'We couldn’t load the systems map',
  errorBody:
    'Fabric (simulated) didn’t answer. Nothing in the demo was changed. Try again in a moment.',
  emptyTitle: 'No demo patients loaded',
  emptyBody:
    'The systems map names the patients and staff in each step. They appear once the demo data loads.',
} as const

const dateFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

/** "Tue, Mar 3" */
export function formatDay(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`))
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

/** "Maria G.", "Maria G. and Omar F.", "Maria G., Omar F. and 2 others" (`max` names at most). */
export function nameList(names: string[], max = 2): string {
  if (names.length <= 1) return names.join('')
  if (names.length <= max) return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
  return `${names.slice(0, max).join(', ')} and ${plural(names.length - max, 'other')}`
}
