// Turning a failed read or write into something worth reading.
//
// Everything is stored on the phone, so there is no "offline" and no server to
// be ahead of. What is left is the storage itself: it can be full, and it can
// fail to read. Both get plain words, in the app's language.

import i18n from '@/lib/i18n';

// Whether the phone ran out of room. Android's storage reports SQLITE_FULL,
// iOS reports a disk-full error, and browsers a quota error.
export function isStorageFull(error: unknown): boolean {
  const message = String((error as { message?: unknown })?.message ?? error).toLowerCase();
  return (
    message.includes('quota') ||
    message.includes('sqlite_full') ||
    message.includes('database or disk is full') ||
    message.includes('no space')
  );
}

export function describeLoadError(_error: unknown): string {
  return i18n.t('error_load');
}

// What to say when a write did not land. Nothing queues: the screen keeps what
// the user entered and says it did not save.
export function describeWriteError(error: unknown, what: 'save' | 'delete' | 'import' = 'save'): string {
  if (isStorageFull(error)) return i18n.t('error_storage_full');
  return i18n.t(`error_${what}`);
}
