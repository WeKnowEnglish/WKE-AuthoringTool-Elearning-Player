/**
 * Who may delete a media asset in /teacher/media.
 *
 * Assets in the shared School library can be uploaded by other teachers or by the
 * platform. Only the teacher who uploaded an asset may delete it; everyone else sees
 * the asset read-only, and the server rejects their delete attempts.
 */

export type MediaOwnership = {
  uploaded_by?: string | null;
};

export const SHARED_MEDIA_DELETE_ERROR =
  "You can only delete media you uploaded. Shared school library assets can't be deleted.";

export function canDeleteMediaAsset(
  asset: MediaOwnership | null | undefined,
  viewerId: string | null | undefined,
): boolean {
  const owner = asset?.uploaded_by?.trim() ?? "";
  const viewer = viewerId?.trim() ?? "";
  if (!owner || !viewer) return false;
  return owner === viewer;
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
