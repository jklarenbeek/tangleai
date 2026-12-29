/** Rows in the order of their ids, as a new list. */
export const byId = <T extends { id: string }>(rows: Iterable<T>): T[] => [...rows].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
