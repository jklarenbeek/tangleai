/** `@jarenjs/db/node` on the PostgreSQL leg: `nodeDriver()` is a marker the leg's `openStore` turns into a PostgreSQL driver. */
export * from '@jarenjs/db/node';
export function nodeDriver(options) { return { postgresLeg: true, options }; }
