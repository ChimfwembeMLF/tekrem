/**
 * Row types for the generic record screens. Every row has a UUID `id` and camelCase columns
 * (api-conventions.md). Resource-specific feature folders (projects, finance, …) export their
 * own precise types; `DataPage` works against the loose `RecordRow`.
 */

export interface RecordRow {
  id: string;
  createdAt?: string;
  updatedAt?: string;
  archivedAt?: string | null;
  createdBy?: string | null;
  [key: string]: unknown;
}

/** An included relation is returned as `{ id, name }` (api-conventions.md § include). */
export interface RelationRef {
  id: string;
  name: string;
}

/** A lookup row: just the id and its label column, used to populate select inputs. */
export interface LookupRow {
  id: string;
  [label: string]: unknown;
}
