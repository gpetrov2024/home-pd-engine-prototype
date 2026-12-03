import { Faker, en } from '@faker-js/faker'

/**
 * The seed's own Faker, with a fixed seed, so every load and every machine gets
 * the same addresses and the same small night-to-night noise.
 *
 * Faker never decides anything that drives a flag: those nights are written out
 * by hand in treatments.ts.
 */
export const faker = new Faker({ locale: [en] })
faker.seed(20260302)
