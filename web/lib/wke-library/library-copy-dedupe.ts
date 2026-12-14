/**
 * Server-side de-duplication for "Assign to class" from the WKE Library.
 *
 * Each time a teacher opened "Assign to class" on a Library preview, a fresh copy
 * of the library item was inserted into their Activity Bank. These helpers decide
 * whether an existing private copy can be reused instead: it must belong to the
 * same library item (and catalog version), keep the library title and format, and
 * must not have been edited since it was created.
 */

export const WKE_LIBRARY_FORK_VIA = "wke_library_fork";

/** created_at vs updated_at slack (both default to now() on insert). */
export const UNMODIFIED_COPY_TOLERANCE_MS = 5_000;

export type LibraryCopyCandidate = {
  id: string;
  title: string;
  format: string;
  created_at: string | null;
  updated_at: string | null;
  source: unknown;
};

export type LibraryCopyTarget = {
  libraryItemId: string;
  format: string;
  title: string;
  libraryVersion?: string | number | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function normalizeVersion(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  return String(value);
}

function timestamp(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/** True when the bank row is an untouched copy of exactly this library item. */
export function isUnmodifiedLibraryCopy(
  row: LibraryCopyCandidate,
  target: LibraryCopyTarget,
): boolean {
  const source = asRecord(row.source);
  if (!source) return false;
  if (source.via !== WKE_LIBRARY_FORK_VIA) return false;
  if (source.libraryItemId !== target.libraryItemId) return false;
  if (row.format !== target.format) return false;
  if (row.title.trim() !== target.title.trim()) return false;
  if (
    normalizeVersion(source.libraryVersion) !==
    normalizeVersion(target.libraryVersion)
  ) {
    return false;
  }
  const created = timestamp(row.created_at);
  const updated = timestamp(row.updated_at);
  if (created === null || updated === null) return false;
  return updated - created <= UNMODIFIED_COPY_TOLERANCE_MS;
}

/** Newest reusable copy, or null when a fresh copy must be created. */
export function pickReusableLibraryCopy(
  rows: readonly LibraryCopyCandidate[],
  target: LibraryCopyTarget,
): LibraryCopyCandidate | null {
  const matches = rows.filter((row) => isUnmodifiedLibraryCopy(row, target));
  if (!matches.length) return null;
  return [...matches].sort(
    (a, b) => (timestamp(b.created_at) ?? 0) - (timestamp(a.created_at) ?? 0),
  )[0];
}
