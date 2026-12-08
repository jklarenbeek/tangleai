/**
 * The server side of the desktop's state, for an application whose desktop
 * keeps its state in the application's own database. The application serves
 * `tangle_os_state` (over HTTP to its desktop page, or from its framed page
 * over the port the desktop handed it) with {@link serveDesktopState}, over a
 * repository on its own storage: a table made from
 * {@link DESKTOP_STATE_MODEL} by `@jarenjs/db` (SQLite or PostgreSQL alike;
 * {@link dbStateRepository} is that repository over a store the application
 * opened), or any store that can compare and set one row.
 *
 * Who owns a document is the server's to say, from its own session: a
 * person's documents (`scope: person`) belong to the signed-in person, the
 * application's (`scope: application`) to the tenant, and the caller never
 * names an owner. Nothing here imports a database driver.
 */
import { STATE_REFUSALS, type StateDocument, type StateRefusal, type StateScope } from './state.ts';

export type { StateDocument, StateRefusal, StateScope } from './state.ts';
// the contract these handlers answer, importable without the desktop
export { STATE_CONTRACT, STATE_REFUSALS } from './state.ts';

/** A refusal the contract declares, for `owner` or a repository to throw: the caller hears its code, and its desktop does not ask again by itself. */
export function stateRefusal(code: StateRefusal, message: string = code): Error & { code: StateRefusal } {
  if (!Object.hasOwn(STATE_REFUSALS, code)) throw new TypeError(`'${code}' is not a refusal tangle_os_state declares`);
  return Object.assign(new Error(message), { code });
}
/** Who is asking, as the server's session knows it. */
export type StateOwner = { person: string, application: string };
/** One kept row: the owner it belongs to (the person, or the application), and the document. */
export type StateRow = { owner: string, scope: StateScope, key: string, value: unknown, revision: number, updatedAt: string };
/**
 * The storage a server gives the desktop state. `swap` must compare and set
 * in one step (a transaction, or `UPDATE … WHERE revision = ?`): it stores the
 * document only when the kept revision is still `ifRevision` (0 when there is
 * none), deleting it for a null value, and answers the row it found otherwise.
 */
export type StateRepository = {
  list(owner: StateOwner): Promise<StateDocument[]>,
  swap(owner: StateOwner, document: { scope: StateScope, key: string, value: unknown }, ifRevision: number): Promise<{ revision: number } | { conflict: StateDocument }>,
};

/**
 * The table the documents live in, as a `@jarenjs/db` model document: one
 * collection keyed by `<owner>\u001f<scope>\u001f<key>` (the unit separator: PostgreSQL's text holds no NUL), read by owner.
 */
export const DESKTOP_STATE_MODEL = {
  $model: '0.1',
  collections: {
    desktop_state: {
      schema: {
        type: 'object', additionalProperties: false, required: ['id', 'owner', 'scope', 'key', 'value', 'revision', 'updatedAt'],
        properties: {
          id: { type: 'string', maxLength: 600 },
          owner: { type: 'string', maxLength: 200 },
          scope: { enum: ['person', 'application'] },
          key: { type: 'string', maxLength: 200 },
          value: {},
          revision: { type: 'integer', minimum: 1 },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      key: '/id',
      indexes: [{ name: 'by_owner', path: ['$.owner', '$.scope'] }],
    },
  },
} as const;

/** The row's id in {@link DESKTOP_STATE_MODEL}. */
export const stateRowId = (owner: string, scope: StateScope, key: string) => `${owner}\u001f${scope}\u001f${key}`;
/** Whose a document is: the person's id for `person`, the application's (tenant's) for `application`. */
export const ownerOf = (owner: StateOwner, scope: StateScope) => scope === 'person' ? `person:${owner.person}` : `application:${owner.application}`;

/** A repository in memory: for tests, and the shape a database repository follows. */
export function memoryStateRepository(now: () => string = () => new Date().toISOString()): StateRepository & { rows(): StateRow[] } {
  const rows = new Map<string, StateRow>();
  return {
    async list(owner) {
      return [...rows.values()]
        .filter(r => r.owner === ownerOf(owner, r.scope))
        .map(r => ({ scope: r.scope, key: r.key, value: structuredClone(r.value), revision: r.revision }));
    },
    async swap(owner, document, ifRevision) {
      const who = ownerOf(owner, document.scope), id = stateRowId(who, document.scope, document.key), current = rows.get(id);
      if ((current?.revision ?? 0) !== ifRevision) {
        return { conflict: current ? { scope: current.scope, key: current.key, value: structuredClone(current.value), revision: current.revision } : { ...document, value: null, revision: 0 } };
      }
      const revision = ifRevision + 1;
      if (document.value === null) rows.delete(id);
      else rows.set(id, { owner: who, scope: document.scope, key: document.key, value: structuredClone(document.value), revision, updatedAt: now() });
      return { revision };
    },
    rows: () => [...rows.values()].map(r => structuredClone(r)),
  };
}

/**
 * The part of a `@jarenjs/db` store that {@link dbStateRepository} uses, by shape: nothing here imports the
 * package. A store opened from {@link DESKTOP_STATE_MODEL}, on SQLite or PostgreSQL, has it.
 */
export type StateStore = {
  collection(name: 'desktop_state'): { list(query: unknown): Promise<unknown[]> },
  transaction<R>(body: (tx: { collection(name: 'desktop_state'): StateCollection }) => Promise<R>,
    options?: { mode?: 'immediate', retry?: { attempts: number } }): Promise<R>,
};
type StoredRow = StateRow & { id: string };
type StateCollection = {
  get(key: string): Promise<unknown>,
  put(row: StoredRow): Promise<unknown>,
  delete(key: string): Promise<unknown>,
};

/**
 * The repository on a `@jarenjs/db` store opened from {@link DESKTOP_STATE_MODEL}: SQLite or PostgreSQL alike,
 * the host's driver and file or database. A save compares and sets in one transaction that holds the store's
 * writer lock (SQLite's `BEGIN IMMEDIATE`, an advisory lock on PostgreSQL), so two saves from the same revision
 * never both win; a busy store is tried again.
 */
export function dbStateRepository(store: StateStore, now: () => string = () => new Date().toISOString()): StateRepository {
  const documentOf = (row: StoredRow): StateDocument => ({ scope: row.scope, key: row.key, value: row.value, revision: row.revision });
  const byOwner = (who: string) => ({ $for: { it: '$[*]' }, $where: { $eq: ['$it.owner', who] }, $orderby: [{ $key: '$it.id' }], $return: '$it' });
  return {
    async list(owner) {
      const rows = store.collection('desktop_state');
      const person = await rows.list(byOwner(ownerOf(owner, 'person'))) as StoredRow[];
      const application = await rows.list(byOwner(ownerOf(owner, 'application'))) as StoredRow[];
      return [...person, ...application].map(documentOf);
    },
    swap(owner, document, ifRevision) {
      const who = ownerOf(owner, document.scope), id = stateRowId(who, document.scope, document.key);
      return store.transaction(async (tx) => {
        const rows = tx.collection('desktop_state');
        const current = await rows.get(id) as StoredRow | undefined;
        if ((current?.revision ?? 0) !== ifRevision) return { conflict: current ? documentOf(current) : { ...document, value: null, revision: 0 } };
        const revision = ifRevision + 1;
        if (document.value === null) { if (current) await rows.delete(id); }
        else await rows.put({ id, owner: who, scope: document.scope, key: document.key, value: document.value, revision, updatedAt: now() });
        return { revision };
      }, { mode: 'immediate', retry: { attempts: 5 } });
    },
  };
}

/**
 * The `tangle_os_state` handlers over a repository. `owner` answers who is
 * signed in for a call (from the request's session); it throws
 * `stateRefusal('signed-out')` for a caller that is not. A repository (or a
 * wrapper around one) throws `forbidden`, `too-large` or `full` the same way,
 * and the caller hears that declared code, not a server failure.
 */
export function serveDesktopState(repository: StateRepository, owner: (context?: unknown) => StateOwner) {
  // a declared refusal answers as itself through the binding's ctx.fail; anything else stays the binding's own failure
  const refusing = async <T>(context: any, run: () => Promise<T>) => {
    try { return await run(); } catch (error: any) {
      if (typeof error?.code === 'string' && Object.hasOwn(STATE_REFUSALS, error.code) && typeof context?.fail === 'function') return context.fail(error.code);
      throw error;
    }
  };
  return {
    'state.load': (_input: unknown, context?: unknown) => refusing(context, async () => ({ documents: await repository.list(owner(context)) })),
    'state.save': ({ scope, key, value, ifRevision }: { scope: StateScope, key: string, value: unknown, ifRevision: number }, context?: unknown) =>
      refusing(context, async () => repository.swap(owner(context), { scope, key, value }, ifRevision)),
  };
}
