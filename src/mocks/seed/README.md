# Seeded mock data (owner: Dylan, with Davin)

All demo patients, staff and their histories are generated here from
`docs/personas.md`, using Faker with a **fixed seed** so everyone sees the same
people and numbers on every machine and in every demo.

Rules:

- Every record must match the types in `src/contracts/domain.ts` and pass its Zod schema.
- Persona names and situations must match `docs/personas.md` exactly.
- No real patient data, ever. No real clinic or company names without approval.
