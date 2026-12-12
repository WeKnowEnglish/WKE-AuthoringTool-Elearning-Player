/**
 * Who may delete a media asset in /teacher/media.
 *
 * Assets in the shared School library can be uploaded by other teachers or by the
 * platform. Only the teacher who uploaded an asset may delete it; everyone else sees
 * the asset read-only, and the server rejects their delete attempts.
 *
 * Curated catalog imports (`npm run assets:import -- --owner-id <teacher-uuid>`)
 * are stored under `<owner-id>/ai-library/<collection>/...` and carry that teacher's
 * id in `uploaded_by`. They are shared School library content, not that teacher's
 * personal uploads, so ownership by `uploaded_by` alone is not enough: catalog
 * assets are never deletable from the teacher Asset Library.
 */

export type MediaOwnership = {
  uploaded_by?: string | null;
  storage_path?: string | null;
};

export const SHARED_MEDIA_DELETE_ERROR =
  "You can only delete media you uploaded. Shared school library assets can't be deleted.";

/** Storage folder used by the curated catalog importer (scripts/import-ai-asset-library.mjs). */
export const CATALOG_MEDIA_FOLDER = "ai-library";

/** True for curated, shared catalog assets (imported into `<owner>/ai-library/...`). */
export function isCatalogMediaAsset(asset: MediaOwnership | null | undefined): boolean {
  const path = asset?.storage_path?.trim() ?? "";
  if (!path) return false;
  const segments = path.split("/").filter(Boolean);
  return segments.slice(0, -1).includes(CATALOG_MEDIA_FOLDER);
}

export function canDeleteMediaAsset(
  asset: MediaOwnership | null | undefined,
  viewerId: string | null | undefined,
): boolean {
  const owner = asset?.uploaded_by?.trim() ?? "";
  const viewer = viewerId?.trim() ?? "";
  if (!owner || !viewer) return false;
  if (owner !== viewer) return false;
  if (isCatalogMediaAsset(asset)) return false;
  return true;
}

/** Keep only the ids of assets the viewer may delete (for bulk selection). */
export function filterDeletableMediaIds<T extends MediaOwnership & { id: string }>(
  assets: readonly T[],
  viewerId: string | null | undefined,
): string[] {
  return assets
    .filter((asset) => canDeleteMediaAsset(asset, viewerId))
    .map((asset) => asset.id);
}
