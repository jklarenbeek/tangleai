/** `@jarenjs/db/node` on the PostgreSQL leg: `nodeDriver()` is the leg's PostgreSQL driver that takes a path (`db.mjs`). */
import { legDriver } from './db.mjs';
export * from '@jarenjs/db/node';
export function nodeDriver(options) { return legDriver(options); }
