import { z } from 'zod'
import type {
  Address,
  CarePartner,
  CareMessage,
  Consent,
  Delivery,
  DeliveryWindow,
  ExitReason,
  Flag,
  MessageThread,
  Order,
  OrderLine,
  Outcome,
  Patient,
  Prescription,
  RiskReason,
  RiskScore,
  SimClock,
  StaffMember,
  SuggestedNextStep,
  SupplyForecast,
  SupplyItem,
  SupplyLevel,
  Task,
  Treatment,
  Trip,
  Visit,
} from './domain'

/**
 * ZOD SCHEMAS FOR THE DOMAIN CONTRACTS (assigned to Grace, platform)
 *
 * One schema per type in ./domain.ts. Mock APIs and seed data parse with these,
 * so broken mock data fails loudly instead of silently breaking a screen:
 *
 *   const patient = PatientSchema.parse(json)
 *
 * schemas.test.ts checks that each schema parses to exactly its type, so if a
 * schema and its type drift apart (a field added to one but not the other), the
 * type check fails. Change both in the same pull request.
 *
 * The schemas are a little stricter than the types: whole numbers for minutes,
 * fluid removal and counts, a score from 0 to 100, at most 3 reasons, at least
 * one line per order, and a reason for every "not at risk" dismissal.
 */

const id = z.string().min(1)
const isoDate = z.iso.date()
const count = z.number().int().nonnegative()

// ---- Enums ----
export const RiskLevelSchema = z.enum(['high', 'medium', 'ok'])
export const RiskReasonCodeSchema = z.enum([
  'short-treatments',
  'skipped-treatments',
  'uf-down',
  'drain-alarms',
  'alarms-up',
  'low-supplies',
  'late-reorder',
])
export const TreatmentStatusSchema = z.enum(['complete', 'short', 'skipped'])
export const NextStepKindSchema = z.enum(['call', 'retraining', 'prescription-review', 'referral'])
export const TaskStatusSchema = z.enum(['open', 'escalated', 'closed'])
export const OutcomeActionSchema = z.enum([
  'called',
  'left-message',
  'texted',
  'retraining-booked',
  'prescription-review',
  'referred',
  'not-at-risk',
])
export const OutcomeResultSchema = z.enum(['back-on-track', 'follow-up-needed', 'no-change'])
export const ExitReasonCodeSchema = z.enum(['in-center-hd', 'transplant', 'death', 'other'])
export const OrderStatusSchema = z.enum([
  'placed',
  'confirmed',
  'shipped',
  'out-for-delivery',
  'delivered',
])
export const TripStatusSchema = z.enum([
  'requested',
  'approved',
  'order-sent',
  'confirmed',
  'completed',
  'cancelled',
])

// ---- Simulation clock ----
export const SimClockSchema = z.object({
  day: count,
  date: isoDate,
}) satisfies z.ZodType<SimClock>

// ---- People ----
export const StaffMemberSchema = z.object({
  id,
  name: z.string().min(1),
  role: z.enum(['pd-nurse', 'clinic-manager', 'transitional-care', 'vantive-supply-travel']),
}) satisfies z.ZodType<StaffMember>

export const CarePartnerSchema = z.object({
  name: z.string().min(1),
  relationship: z.string().min(1),
}) satisfies z.ZodType<CarePartner>

// ---- Patients and treatments ----
export const PrescriptionSchema = z.object({
  id,
  patientId: id,
  effectiveFrom: isoDate,
  plannedMinutes: count,
  cyclesPerNight: count,
  fillVolumeMl: count,
  targetUfMl: z.number().int(),
  bagsPerNight: count,
}) satisfies z.ZodType<Prescription>

export const PatientSchema = z.object({
  id,
  name: z.string().min(1),
  ageRange: z.string().min(1),
  clinicName: z.string().min(1),
  nurseId: id,
  pdStartDate: isoDate,
  therapy: z.literal('APD'),
  carePartner: CarePartnerSchema.optional(),
  prescription: PrescriptionSchema,
  status: z.enum(['active', 'exited']),
}) satisfies z.ZodType<Patient>

export const TreatmentSchema = z.object({
  id,
  patientId: id,
  date: isoDate,
  status: TreatmentStatusSchema,
  prescriptionId: id,
  plannedMinutes: count,
  actualMinutes: count,
  ufMl: z.number().int(),
  drainAlarms: count,
  otherAlarms: count,
}) satisfies z.ZodType<Treatment>

// ---- Engine ----
export const RiskReasonSchema = z.object({
  code: RiskReasonCodeSchema,
  label: z.string().min(1),
  detail: z.string().optional(),
}) satisfies z.ZodType<RiskReason>

export const RiskScoreSchema = z.object({
  patientId: id,
  date: isoDate,
  score: z.number().min(0).max(100),
  level: RiskLevelSchema,
  reasons: z.array(RiskReasonSchema).max(3),
  newPatientThresholds: z.boolean(),
  flaggedOnlyByNewPatientThresholds: z.boolean(),
  baselineFrom: isoDate,
}) satisfies z.ZodType<RiskScore>

export const FlagSchema = z.object({
  id,
  patientId: id,
  raisedOn: isoDate,
  level: RiskLevelSchema,
  reasons: z.array(RiskReasonSchema).max(3),
  nurseId: id,
  taskId: id,
}) satisfies z.ZodType<Flag>

// ---- Nurse workflow ----
export const SuggestedNextStepSchema = z.object({
  kind: NextStepKindSchema,
  text: z.string().min(1),
}) satisfies z.ZodType<SuggestedNextStep>

export const TaskSchema = z.object({
  id,
  flagId: id,
  patientId: id,
  assignedTo: id,
  createdOn: isoDate,
  dueOn: isoDate,
  suggestedNextStep: SuggestedNextStepSchema,
  status: TaskStatusSchema,
  escalatedOn: isoDate.optional(),
  escalatedTo: id.optional(),
  closedOn: isoDate.optional(),
  outcomeId: id.optional(),
}) satisfies z.ZodType<Task>

export const OutcomeSchema = z
  .object({
    id,
    taskId: id,
    patientId: id,
    loggedOn: isoDate,
    loggedBy: id,
    action: OutcomeActionSchema,
    reached: z.enum(['patient', 'care-partner', 'no-one']),
    result: OutcomeResultSchema,
    followedSuggestion: z.boolean(),
    whyNotFollowed: z.string().min(1).optional(),
    notAtRiskReason: z.string().min(1).optional(),
    note: z.string().optional(),
  })
  .refine((o) => o.action !== 'not-at-risk' || o.notAtRiskReason !== undefined, {
    message: 'A "not at risk" dismissal needs a reason.',
    path: ['notAtRiskReason'],
  }) satisfies z.ZodType<Outcome>

export const ExitReasonSchema = z.object({
  patientId: id,
  date: isoDate,
  reason: ExitReasonCodeSchema,
  recordedBy: id,
  note: z.string().optional(),
}) satisfies z.ZodType<ExitReason>

export const ConsentSchema = z.object({
  patientId: id,
  shareWithEngine: z.boolean(),
  shareWithCarePartner: z.boolean(),
  updatedOn: isoDate,
}) satisfies z.ZodType<Consent>

// ---- Care messages ----
export const ContactPreferenceSchema = z.enum(['call', 'text', 'mypd'])
export const MessageSenderSchema = z.enum(['patient', 'care-partner', 'nurse'])

/** The longest message, in characters. */
export const MESSAGE_MAX = 1000

export const CareMessageSchema = z.object({
  id,
  patientId: id,
  from: MessageSenderSchema,
  authorName: z.string().min(1),
  body: z.string().trim().min(1).max(MESSAGE_MAX),
  sentOn: isoDate,
  seq: z.number().int().nonnegative(),
  readByNurse: z.boolean(),
}) satisfies z.ZodType<CareMessage>

export const MessageThreadSchema = z.object({
  patientId: id,
  patientName: z.string().min(1),
  nurseName: z.string().min(1),
  preference: ContactPreferenceSchema,
  messages: z.array(CareMessageSchema),
}) satisfies z.ZodType<MessageThread>

// ---- Supplies and travel ----
export const SupplyItemSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  unit: z.string().min(1),
}) satisfies z.ZodType<SupplyItem>

export const SupplyLevelSchema = SupplyItemSchema.extend({
  onHand: count,
  usedPerNight: z.number().nonnegative(),
  daysLeft: z.number().nonnegative(),
}) satisfies z.ZodType<SupplyLevel>

export const SupplyForecastSchema = z.object({
  patientId: id,
  asOf: isoDate,
  items: z.array(SupplyLevelSchema),
  daysLeft: z.number().nonnegative(),
  reorderSuggested: z.boolean(),
  nextDeliveryOn: isoDate.optional(),
}) satisfies z.ZodType<SupplyForecast>

export const OrderLineSchema = SupplyItemSchema.extend({
  quantity: z.number().int().positive(),
}) satisfies z.ZodType<OrderLine>

export const DeliveryWindowSchema = z.object({
  date: isoDate,
  slot: z.enum(['morning', 'afternoon', 'evening']),
}) satisfies z.ZodType<DeliveryWindow>

export const AddressSchema = z.object({
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  state: z.string().min(1),
  postalCode: z.string().min(1),
}) satisfies z.ZodType<Address>

export const OrderSchema = z.object({
  id,
  patientId: id,
  kind: z.enum(['reorder', 'travel']),
  lines: z.array(OrderLineSchema).min(1),
  placedOn: isoDate,
  deliveryWindow: DeliveryWindowSchema,
  deliverTo: AddressSchema,
  status: OrderStatusSchema,
  tripId: id.optional(),
}) satisfies z.ZodType<Order>

export const DeliverySchema = z.object({
  orderId: id,
  status: OrderStatusSchema,
  eta: isoDate,
  history: z.array(
    z.object({
      on: isoDate,
      status: OrderStatusSchema,
      note: z.string().optional(),
    }),
  ),
}) satisfies z.ZodType<Delivery>

export const TripSchema = z.object({
  id,
  patientId: id,
  label: z.string().min(1),
  destination: AddressSchema,
  departOn: isoDate,
  returnOn: isoDate,
  status: TripStatusSchema,
  orderId: id,
  approvedBy: id.optional(),
  approvedOn: isoDate.optional(),
  airlineLetterReady: z.boolean(),
  homeDeliveryMovedTo: isoDate.optional(),
}) satisfies z.ZodType<Trip>

// ---- Transitional care ----
export const VisitSchema = z.object({
  id,
  patientId: id,
  nurseId: id,
  kind: z.enum(['week-one', 'follow-up']),
  scheduledOn: isoDate,
  status: z.enum(['referred', 'scheduled', 'done']),
  summary: z.string().optional(),
}) satisfies z.ZodType<Visit>
