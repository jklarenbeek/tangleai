// a receipts fixture: passes, but one test was skipped, so it proved less than a whole pass
import { it } from 'node:test';
it('passes', () => {});
it('is skipped', { skip: 'an environment this run lacks' }, () => {});
