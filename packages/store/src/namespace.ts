/**
 * Tangle in a namespace of a host's SQLite file (Jaren store namespaces).
 *
 * A host that keeps one file for several applications opens Tangle's stores
 * in a namespace of their own — `openTangleDb({ path, namespace, owner })`
 * for the MAS store, the run log and the other stores of `TANGLE_DB_MODEL`,
 * and the background runtime's worker (`runOpsWorker({ storePath, namespace,
 * owner })`) in a second, because a namespace is one model with one chain.
 * Every object is then `<namespace>__<name>` in the file, while Tangle keeps
 * its collection names, and no transaction spans the host's rows and
 * Tangle's.
 *
 * A fresh namespace starts at today's model: the store opens on it, which
 * creates its tables, and the namespace's chain begins with the zero-step
 * document from that model to itself, recorded with
 * `migrate({ driver, path, namespace }, [migration], { baseline: model, model })`.
 */
import { planModelMigration, sqliteDialect } from '@jarenjs/db';

import { createTangleDbModel } from './model.ts';
import type { GraphVectorDeclaration } from './graph-vector-model.ts';

/** The first document of a fresh namespace: the zero-step migration from `model` to itself. */
export function namespaceStart<M extends object>(model: M, id: string): { model: M, migration: any } {
  return { model, migration: planModelMigration(model as any, model as any, { dialect: sqliteDialect, id }).migration };
}

/** Tangle's own store model and the first document of its namespace. */
export function tangleNamespaceStart(options: { graphVectors?: GraphVectorDeclaration, id?: string } = {}) {
  return namespaceStart(createTangleDbModel({ graphVectors: options.graphVectors }), options.id ?? 'tangle-0000-start');
}
