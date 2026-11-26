import "server-only";

/**
 * The seam to your file storage. Nothing is stored anywhere yet: in demo mode these functions hand back placeholders.
 *
 * Real version (any S3-compatible bucket):
 *  - the bucket is PRIVATE: no public URLs, no public listing;
 *  - the object key is random (e.g. diplomas/<uuid>), never the student's name or number;
 *  - the browser uploads straight to storage with a short-lived presigned PUT URL (5 minutes) whose content type and
 *    length are pinned, so the file never passes through your server and the 1 MB server-action limit does not apply;
 *  - after the upload: sniff the real file type from its first bytes (not the browser's claim) and run a malware scan;
 *    a ClaimDocument stays scanStatus = PENDING until it passes, and an INFECTED one is deleted;
 *  - a document that never gets attached to a registration is deleted after 24 hours.
 */

export type UploadTarget = { uploadId: string; uploadUrl: string | null };

/** Creates the ClaimDocument row and a presigned PUT URL. Demo: no URL, so the browser skips the upload. */
export async function createUploadTarget(): Promise<UploadTarget> {
  return { uploadId: `demo-${crypto.randomUUID()}`, uploadUrl: null };
}

/**
 * A presigned GET URL that works for about 2 minutes. Call it only AFTER checking that the caller is the department
 * coordinator of that graduate's department, and write an audit-log entry ("claim.document.viewed") every time.
 */
export async function createViewUrl(
  _documentId: string,
): Promise<string | null> {
  return null;
}

/**
 * Deletes the object and sets ClaimDocument.deletedAt. Run it from a scheduled job (once a day) for every document whose
 * deleteAfter has passed. deleteAfter is set to the decision date + DIPLOMA_RETENTION_DAYS when a coordinator decides.
 */
export async function deleteDocument(_documentId: string): Promise<void> {
  return;
}
