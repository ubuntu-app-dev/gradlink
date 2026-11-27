/* One place for what counts as an acceptable diploma upload. Used by the form and re-checked on the server. */

/**
 * Private file storage isn't connected yet (see lib/uploads/diploma-storage.ts). Until it is, registration doesn't ask
 * for a diploma: the department coordinator confirms the claim against the registrar's record and the graduate's note.
 * Set this to true once uploads really reach storage.
 */
export const DIPLOMA_UPLOADS_ENABLED = false;

export const DIPLOMA_MAX_BYTES = 5 * 1024 * 1024;
export const DIPLOMA_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;
export const DIPLOMA_ACCEPT =
  ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

/** How long a diploma may be kept after the coordinator decides. A daily job must delete anything older. */
export const DIPLOMA_RETENTION_DAYS = 7;

export function formatBytes(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Returns an error message, or null when the file is acceptable. The browser-reported type is only a first filter. */
export function diplomaFileError(file: {
  type: string;
  size: number;
}): string | null {
  if (!(DIPLOMA_TYPES as readonly string[]).includes(file.type))
    return "Upload a PDF, JPG or PNG file.";
  if (file.size > DIPLOMA_MAX_BYTES)
    return `That file is too large. The limit is ${formatBytes(DIPLOMA_MAX_BYTES)}.`;
  if (file.size === 0) return "That file is empty.";
  return null;
}
