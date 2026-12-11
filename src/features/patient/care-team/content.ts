import { tr, type Language } from '@/app/language'
import type { CarePartner } from '@/contracts/domain'
import { carePartnerLabel, firstName, relationshipWord } from '../home/content'

/** On-screen text and checks for the MyPD care team screen (owner: Dylan). */

export const NAME_MAX = 60
export const RELATIONSHIP_MAX = 40

/** What a care partner can do once added (J2-B1-d), in the patient's words. */
export const carePartnerCan = (lang: Language = 'en'): readonly string[] => [
  tr(
    lang,
    'See your treatments and supplies in MyPD',
    'Ver sus tratamientos y suministros en MyPD',
  ),
  tr(
    lang,
    'Confirm a supply reorder for you',
    'Confirmar por usted un nuevo pedido de suministros',
  ),
  tr(lang, 'Get delivery and trip alerts', 'Recibir avisos de entregas y viajes'),
]

/** The same list, said to the care partner. */
export const carePartnerCanYou = (
  patientName: string,
  lang: Language = 'en',
): readonly string[] => {
  const first = firstName(patientName)
  return [
    tr(
      lang,
      `See ${first}’s treatments and supplies in MyPD`,
      `Ver los tratamientos y suministros de ${first} en MyPD`,
    ),
    tr(
      lang,
      `Confirm a supply reorder for ${first}`,
      `Confirmar un nuevo pedido de suministros para ${first}`,
    ),
    tr(lang, 'Get delivery and trip alerts', 'Recibir avisos de entregas y viajes'),
  ]
}

export interface CarePartnerDraft {
  name: string
  relationship: string
}

export interface CarePartnerErrors {
  name?: string
  relationship?: string
}

/** The check before saving. Returns the trimmed care partner, or the errors to show. */
export function checkCarePartner(
  draft: CarePartnerDraft,
  lang: Language = 'en',
): {
  errors: CarePartnerErrors
  carePartner?: CarePartner
} {
  const name = draft.name.trim()
  const relationship = draft.relationship.trim()
  const errors: CarePartnerErrors = {}
  const tooLong = (max: number) =>
    tr(lang, `Use ${max} characters or fewer.`, `Use ${max} caracteres o menos.`)
  if (!name) errors.name = tr(lang, 'Add their name.', 'Escriba su nombre.')
  else if (name.length > NAME_MAX) errors.name = tooLong(NAME_MAX)
  if (!relationship)
    errors.relationship = tr(
      lang,
      'Add how they’re related to you, like daughter or friend.',
      'Escriba qué relación tiene con usted, por ejemplo hija o amigo.',
    )
  else if (relationship.length > RELATIONSHIP_MAX) errors.relationship = tooLong(RELATIONSHIP_MAX)
  if (errors.name || errors.relationship) return { errors }
  // Stored with a capital first letter, like the seed ("Daughter").
  const cap = relationship.charAt(0).toUpperCase() + relationship.slice(1)
  return { errors, carePartner: { name, relationship: cap } }
}

/** "J. Burnham, your daughter", or "Your wife" when there's no separate name. */
export function carePartnerWithRelationship(
  carePartner: CarePartner,
  lang: Language = 'en',
): string {
  const label = carePartnerLabel(carePartner, lang)
  const word = relationshipWord(carePartner.relationship, lang)
  return label === carePartner.name
    ? tr(lang, `${label}, your ${word}`, `${label}, su ${word}`)
    : label
}

export type SavedChange = 'added' | 'changed' | 'removed'

/** The calm message after a save, read out once. */
export function savedMessage(
  change: SavedChange,
  carePartner: CarePartner,
  lang: Language = 'en',
): string {
  const who = carePartnerLabel(carePartner, lang)
  if (change === 'added') {
    return tr(
      lang,
      `${who} is your care partner now. They can see your updates and get delivery and trip alerts.`,
      `${who} ahora le acompaña en su cuidado. Puede ver sus novedades y recibir avisos de entregas y viajes.`,
    )
  }
  if (change === 'changed') {
    return tr(
      lang,
      `Saved. ${who} is still your care partner.`,
      `Guardado. ${who} sigue acompañándole en su cuidado.`,
    )
  }
  return tr(
    lang,
    `${who} is no longer your care partner and won’t see your updates. You can add someone again here at any time.`,
    `${who} ya no le acompaña en su cuidado y no verá sus novedades. Puede agregar a alguien de nuevo aquí cuando quiera.`,
  )
}
