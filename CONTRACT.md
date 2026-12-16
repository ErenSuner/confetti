# The boundary between logic and interface

Read this before changing any code. `FEATURES.md` says what to design; this says
what the design is allowed to touch and what it must keep calling.

Kindred does one thing: it remembers birthdays and tells you before they arrive.
Everything lives on the phone. There is no server, no account and no third-party
service. The interface sits on top of a small logic layer (date arithmetic,
notification scheduling, the on-device store, the backup format) that lives
outside the screens. That separation is what makes a redesign safe. Keeping the
app small is what makes it worth having.

---

## Files you may rewrite freely

```
src/app/**          every screen and the navigation layout
src/components/**   every component
src/theme/**        tokens, type scale, ThemeContext
```

New files anywhere are fine.

## Files to leave alone

```
src/context/**            read from these; do not restructure them
src/utils/**              dates, recurrence, nudges, importance,
                          notifications, notificationPermission,
                          birthdayStore, backup, loadError,
                          reminderPreference, search, countdownLabel
src/data/mock.ts          the shared SimpleBirthday type
**/__tests__/**           the logic tests
```

If a screen needs something these do not provide, **add to them rather than
reaching around them**. Reading AsyncStorage from a screen, or recomputing a
date in a component, is how the two halves start drifting apart.

---

## Where the data lives

One AsyncStorage key, `kindred.birthdays.v1` (`STORE_KEY` in
`@/utils/birthdayStore`), holding one JSON document:

```json
{ "version": 1, "rows": [{ "id": "…", "name": "Ada", "date": "1815-12-10", "nudges": ["day_of", "3_days"] }] }
```

On web the same key lives in `localStorage`. Only `birthdayStore.ts` reads or
writes it. Settings are separate keys: `themePref`, `app_language` and
`@settings_nudges` (the reminders master switch).

### Rules the store keeps

- **Writes are whole-document and serialised.** `BirthdaysContext` runs every
  change through one promise queue, so two quick edits cannot overwrite each
  other.
- **An unreadable list is never treated as an empty one.** If the stored text
  does not parse, `loadBirthdays()` copies it to
  `kindred.birthdays.v1.unreadable.<timestamp>` and throws `StoreReadError`. The
  screen shows `loadError` with a retry, and writes stay blocked until a load
  succeeds. Writing over a list you could not read would destroy it.
- **Rows are sanitised on read.** A row without a name or a valid `YYYY-MM-DD`
  date is dropped, not shown broken.
- **One-time migration.** When the key is missing, the store looks for the
  offline cache the old Supabase build left behind (`@cache:simple_birthdays:*`),
  takes the newest copy, saves it under the new key and removes the old cache
  and `sb-*` session keys. A user who installs this build over the old one keeps
  their birthdays without signing in.

### Backup

There is no sync. The user's protection against a lost phone is a text backup
(`@/utils/backup`):

- `serializeBackup(rows)` writes
  `{ "format": "kindred-backup", "version": 1, "exportedAt", "birthdays": [{ name, date, importance }] }`.
  Ids are not exported.
- `parseBackup(text)` accepts that document, a `{ rows }` document, or a bare
  array, including rows exported from the old `simple_birthdays` table (with
  `nudges` as an array or as Postgres text `{a,b}`). Text it cannot read throws
  `BackupFormatError`.
- `mergeBackup(existing, incoming)` only adds. Nothing on the phone is replaced
  or removed. A row with the same normalised name and date is skipped as a
  duplicate.

The backup screen shares the text through the system share sheet and restores
from pasted text. If sharing is not available (web without `navigator.share`),
the text is shown so it can be copied by hand.

---

## What the screens must keep doing

These are the parts most likely to be dropped by accident, because nothing
breaks loudly when they are. No test covers them. The suite is logic-level.

### Every screen that writes

Writes fail: the disk can be full, or the list could not be read. When they do,
the user must be told:

```ts
import { describeWriteError } from '@/utils/loadError';

try {
  await addBirthday(draft);
} catch (e) {
  setError(describeWriteError(e, 'save'));   // 'save' | 'delete' | 'import'
}
```

Never swallow a write failure into `console.error` alone. Never clear the user's
typing on failure.

### Every screen that reads the list

`loadError` must be shown, with a retry. An empty list after a failed load must
not be presented as the empty state. It means "could not read", not "you have
nothing".

### Mounted once, near the root

Four pieces of global furniture. If the navigation shell forgets them, real
features go silent:

| Component | What dies without it |
|---|---|
| `<NotificationSync />` | All reminders. Nothing is ever scheduled. |
| `<UndoSnackbar />` | Undo. Deletions become instant and final. |
| `<HeldNotice />` | The "saved, reminder armed" confirmation after a save. |
| `<AppErrorBoundary>` | A render error becomes a blank white screen. |

They can be restyled or repositioned. They cannot be removed.

---

## Context APIs

What the screens are given. Design freely, but these are the taps the water
comes out of.

### `useBirthdays()`

```
birthdays     SimpleBirthday[]   sorted by daysAway, then name
loading, loadError

getBirthday(id)
addBirthday({ name, date, importance, earlyLead? })
updateBirthday(id, { name?, date?, importance?, earlyLead? })
deleteBirthday(id)
deleteBirthdayWithUndo(birthday)
refreshBirthdays()
exportBackup()        string, the backup text
importBackup(text)    Promise<{ added, skipped }>
```

`date` is `YYYY-MM-DD`. A year of `1000` (`SKIPPED_YEAR`) means the user did not
give one, and no age is shown or spoken.

The computed fields (`date`, `daysAway`, `turningAge`) are recomputed when the
app returns to the foreground and at midnight, so a list left open overnight
still counts down correctly. They also follow the language.

`loading` starts **true** and only goes false once the first load has settled.
"Nothing yet" and "nothing at all" have to be distinguishable: an empty list is
the instruction to cancel every scheduled reminder, so a single frame of
`loading === false` with no birthdays in it would wipe the schedule on every
cold start. `NotificationSync` also skips while `loadError` is set. Screens must
gate their empty state on both for the same reason.

### `useUndo()`

```
pending    { message } | null
stage(action)
undo()
```

Used by the snackbar. Screens normally reach for `deleteBirthdayWithUndo`
instead of staging directly. The undo window is `UNDO_WINDOW_MS` (5 s).

### `useRemindersEnabled()`

From `@/utils/reminderPreference`. Returns `[enabled, setEnabled]` for the master
switch, stored under `NUDGES_KEY`, where the scheduler also reads it. Every
caller sees the same value. Setting it does not reschedule: the caller does,
with `syncBirthdayNotifications(birthdays, value)`, because it has the list.
Screens that promise a reminder check this first, so they never promise one
while the switch is off.

---

## Helpers worth using rather than reinventing

```
@/utils/dates         getNextOccurrence, nextOccurrenceDate, toISODate,
                      monthName, monthShort, weekdayName, weekdayShort,
                      formatMonthHeading, monthKey, formatDayMonth,
                      formatBirthDate, formatReminderMoment, daysInMonth,
                      SKIPPED_YEAR
@/utils/importance    Importance, IMPORTANCE_ORDER, DEFAULT_IMPORTANCE,
                      EarlyLead, EARLY_LEAD_ORDER, DEFAULT_EARLY_LEAD,
                      remindersFor, nudgesForImportance, importanceFromNudges,
                      earlyLeadFromNudges, leadDaysFor
@/utils/countdownLabel  daysChipLabel, daysLongLabel
@/utils/nudges        PRESET_OFFSET_DAYS, DAY_OF
@/utils/notifications syncBirthdayNotifications, planBirthdayNotifications,
                      nextReminderAt, REMINDER_HOUR
@/utils/notificationPermission   useNotificationPermission()
@/utils/loadError     describeLoadError, describeWriteError, isStorageFull
@/utils/search        matchesQuery
@/utils/useClose      useClose(): back if there is history, home if not
```

Every date shown in the app is formatted by `dates.ts`. Formatting one by hand
in a component is how two screens start disagreeing about what day it is.

`nextReminderAt` works out when the next reminder for a birthday will fire, with
the same arithmetic the scheduler uses. Screens that promise a time ("next
reminder 13 December, 09:00") must ask it rather than add days themselves.

### How importance is stored

There is no separate field. Importance is written into `nudges` as the reminder
preset it means:

| Importance | `nudges` | Fires |
|---|---|---|
| `low` | `['day_of']` | 09:00 on the day |
| `medium` | `['3_days', 'day_of']` | three days before, and 09:00 on the day |
| `high` | `[early, '1_week', '3_days', 'day_start', 'day_of']` | the early lead, a week before, three days before, 00:00 and 09:00 on the day |

For `high` the user also picks how early the first reminder comes
(`EarlyLead`: `1_week`, `2_weeks`, `3_weeks`, `1_month`; new birthdays start
on `3_weeks`). When it is `1_week`, the separate week reminder is not written
twice. `remindersFor(importance, early)` is the one list of times the
scheduler and `nextReminderAt` both read. `earlyLeadFromNudges` reads the
choice back; important rows from before it existed read as `1_week`. Backups
write it as `early` on important entries.

`day_of` is added on read whatever the row says. A birthday that arrives with no
warning at all defeats the point of the app. Rows written by older versions with
other presets read back as the nearest importance, never as an error.

---

## Theming

`useTheme()` returns `{ c, mode, pref, setPref, cardShadow, floatShadow }`. `c`
is the active semantic `Palette` from `src/theme/tokens.ts`. `light` and `dark`
are both first-class and swap at runtime. Never hardcode a hex value in a
component.

Words use the system font. Numerals (the day on a leaf, the date column in the
list, countdowns) use Barlow Condensed, loaded in `src/app/_layout.tsx` from
`@expo-google-fonts/barlow-condensed`. If the font fails to load, the app starts
anyway on the system font. Changing the typeface means changing the import there
as well as `src/theme/type.ts`.

---

## Before you finish

```bash
npx tsc --noEmit                # must be clean
npx jest                        # all must pass
npx eslint src --ext .ts,.tsx   # zero errors
```

If a test fails, the change reached past the boundary. That is the signal this
document exists to give.

---

## Adding something back

The app was much bigger once: people, notes, photos, events, routines, shared
holidays, accounts and a server. It was cut down because the point of it got
lost. Before adding anything, the question is not "would this be useful" but
"does someone open this app to do it". Almost always the answer is no, and the
feature belongs somewhere else.

Anything that would send data off the phone (sync, analytics, crash reporting,
an account) is a product decision, not a refactor. Raise it first.
