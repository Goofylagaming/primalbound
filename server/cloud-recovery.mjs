const TEMPORARY_DATABASE_WARNING = "Preview only: this free Render database expires after 30 days and has no backups. Keep a JSON export.";

/** Describe only recovery protection explicitly configured for this deployment. */
export function cloudStorageCapabilities({
  sqliteMode = false,
  temporaryDatabase = true,
  recoveryWindowDays = null,
} = {}) {
  const temporary = !sqliteMode && temporaryDatabase !== false;
  const parsedDays = Number(recoveryWindowDays);
  const recoverableDays = !sqliteMode && !temporary && Number.isSafeInteger(parsedDays) && parsedDays >= 1 && parsedDays <= 30
    ? parsedDays
    : null;

  return {
    temporaryDatabase: temporary,
    recoveryWindowDays: recoverableDays,
    warning: temporary ? TEMPORARY_DATABASE_WARNING : null,
  };
}
