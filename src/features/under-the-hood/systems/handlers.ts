import { http } from 'msw'
import { respond } from '@/mocks/service'
import { allPatients, allStaff, today } from '@/mocks/views'
import { DIRECTORY_URL, DirectorySchema } from './api'

/** SIMULATED FABRIC: the staff and patient directory for Under the hood (owner: Davin). */
export const handlers = [
  http.get(DIRECTORY_URL, ({ request }) =>
    respond('fabric', request, DirectorySchema, ({ empty }) => ({
      clock: today(),
      staff: empty ? [] : allStaff(),
      patients: empty
        ? []
        : allPatients().map((p) => ({
            id: p.id,
            name: p.name,
            carePartnerName: p.carePartner?.name ?? null,
          })),
    })),
  ),
]
