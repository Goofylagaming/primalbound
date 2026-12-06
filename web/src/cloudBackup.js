/** Build the regular Legacy import format from a confirmed cloud revision. */
export function createCloudBackup(save, revision, exportedAt = new Date().toISOString()) {
  if (!save || typeof save !== "object" || Array.isArray(save)) {
    throw new TypeError("A saved cloud record is required.");
  }
  if (!Number.isSafeInteger(revision) || revision < 1) {
    throw new TypeError("A valid cloud revision is required.");
  }
  if (typeof exportedAt !== "string" || !Number.isFinite(Date.parse(exportedAt))) {
    throw new TypeError("A valid export timestamp is required.");
  }

  return {
    filename: "primalbound-cloud-save-r" + revision + ".json",
    contents: JSON.stringify({ ...save, exportedAt }, null, 2),
    revision,
  };
}
