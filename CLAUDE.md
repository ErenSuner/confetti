# CLAUDE.md

Guidance for AI assistants working in this repository.

## ⚠️ Expo has changed

This project is on **Expo SDK 54 / React Native 0.81 / React 19**. APIs have
moved between versions. Before writing any Expo/React Native code, read the
exact versioned docs at <https://docs.expo.dev/versions/v54.0.0/>. Do not rely
on memory of older Expo APIs.

## Read these first

Two design documents govern how this codebase is meant to be changed. Read them
before touching anything. They are not optional background.

- **`CONTRACT.md`**: the boundary between logic and interface. Which files you
  may rewrite freely, which to leave alone, the exact Context APIs and util
  helpers you must call rather than reinvent, the storage rules, and the global
  components that must stay mounted. **This is the most important file in the
  repo.**
- **`FEATURES.md`**: what the app does, what information needs a home, and the
  current design. The product brief; the "why" behind the data model.

## What this app is

**Birthleaf**: a private mobile app that remembers birthdays. Add a name and a
date, get told before the day arrives. That is the whole product.

It was called Kindred until version 3.3.0. The package id
(`com.erensuner.kindred`), slug, scheme, repository, storage keys and the
`kindred-backup` format keep the old name on purpose: changing them would orphan
people's lists, backups and installs.

**Everything lives on the phone.** No account, no server, no database, no
analytics, no crash reporting, no third-party service of any kind. The app must
work in airplane mode from the first launch.

It used to be much bigger: people with relationships and photos, notes and gift
ideas, special days, personal events, weekly routines, shared holidays, contacts
import, accounts on Supabase, Sentry. All of that was deliberately removed. If a
change would add a capability back, or send any data off the device, that is a
product decision, not a refactor: raise it first.

## Stack

- **Expo SDK 54**, React Native 0.81, React 19, TypeScript (strict).
- **expo-router**: file-based routing, typed routes enabled, React Compiler on
  (see `app.json` `experiments`).
- **AsyncStorage**: the only store. One JSON document under
  `kindred.birthdays.v1` (`localStorage` on web).
- **expo-notifications**: local reminders only, no push.
- **expo-calendar**: writes the list into the phone's calendar on request.
- **react-native-android-widget**: the Android home screen widget. Its
  background task is registered in `index.js`, the app's entry point (it wraps
  `expo-router/entry`). Needs a native build; there is nothing to see on web.
- **i18next / react-i18next**: Turkish + English (`src/locales/{tr,en}.json`).
- **react-native-reanimated** for the segmented control and list motion;
  **gesture-handler** for the root view.
- Fonts: system font for words, Barlow Condensed for numerals, via
  `@expo-google-fonts/barlow-condensed` (bundled, no network).
- Icons: Ionicons via `@expo/vector-icons`.
- Targets iOS, Android, and web (static export).

## Commands

```bash
npm start            # expo start
npm run ios          # / android / web
npm test             # jest (jest-expo preset)
npm run test:watch
npm run lint         # expo lint (eslint-config-expo, flat config)
npx tsc --noEmit     # typecheck, must be clean
```

Before finishing any change, all three must pass (per CONTRACT.md):

```bash
npx tsc --noEmit
npx jest                          # logic tests, all must pass
npx eslint src --ext .ts,.tsx     # zero errors
```

## Architecture: the logic/interface split

The app is deliberately structured so the **interface can be replaced without
disturbing the logic underneath**. Respecting this line is the whole point.

```
src/app/**        Screens + navigation (expo-router). REWRITE FREELY.
src/components/**  UI components. REWRITE FREELY.
src/theme/**       tokens, type scale, ThemeContext. REWRITE FREELY.
src/widget/**      Android home screen widget (look, background task, sync). REWRITE FREELY.

src/context/**    React providers exposing the Context APIs. READ, DON'T RESTRUCTURE.
src/utils/**       dates, recurrence, nudges, importance, notifications,
                   notificationPermission, birthdayStore, backup, loadError,
                   reminderPreference, reminderTime, calendarExport, upcoming,
                   search, countdownLabel. LEAVE ALONE.
src/data/mock.ts   the SimpleBirthday type. LEAVE ALONE.
**/__tests__/**    Logic tests. LEAVE ALONE.
```

**Rule:** if a screen needs something the logic layer doesn't provide, *add to
the logic layer* rather than reaching around it. Never read or write the
birthday store from a screen. Never compute or format a date by hand in a
component: use `@/utils/dates`. If a test fails, the change reached past the
boundary.

### Data flow

`src/utils/birthdayStore.ts` owns the AsyncStorage document: load (with a
one-time migration from the old Supabase offline cache), save, row sanitising,
and the unreadable-list guard. `BirthdaysContext` holds the rows, runs every
write through one serialised queue, and exposes `useBirthdays()`; screens read
from that hook. Backup text is produced and parsed by `src/utils/backup.ts`. The
Context APIs are documented exhaustively in CONTRACT.md: `useBirthdays()`,
`useUndo()`, `useRemindersEnabled()`.

### Screens

```
src/app/index.tsx             home: next birthday leaf, month-grouped list, add button
src/app/birthday/new.tsx      add sheet (modal)
src/app/birthday/[id].tsx     edit sheet (modal) with delete
src/app/settings/index.tsx    reminders switch and time, theme, language, data, calendar
src/app/settings/backup.tsx   share backup, restore by pasting
```

There is no sign-in and no welcome screen. The app opens on the list. Close
buttons use `useClose()` from `@/utils/useClose`, which goes back when there is
history and home when there is not (a page opened directly on web).

### Provider tree

Set in `src/app/_layout.tsx`, outermost first:
`AppErrorBoundary → ThemeProvider → UndoProvider → BirthdaysProvider →
ThemedApp`.

### Global furniture: must stay mounted near root

Removing any of these silently breaks a feature (they can be restyled/moved, not
removed):

| Component | Breaks if removed |
|---|---|
| `<NotificationSync />` | All scheduled reminders |
| `<WidgetSync />` | The widget redrawing when the list changes |
| `<UndoSnackbar />` | Undo: deletions become final |
| `<HeldNotice />` | The "saved" confirmation after adding or editing |
| `<AppErrorBoundary>` | Render errors become a blank white screen |

## Conventions

- **Path alias:** `@/*` → `src/*`, `@/assets/*` → `assets/*`.
- **Domain type** lives in `src/data/mock.ts` (`SimpleBirthday`).
- **Every date** the user sees is formatted by `src/utils/dates.ts`. Formatting
  by hand in a component causes screens to disagree about "today".
- **Importance and the first reminder are stored as reminder presets**, not as
  fields. Go through `@/utils/importance` (`importanceFor`,
  `nudgesForImportance`, `importanceFromNudges`, `earlyLeadFromNudges`); never
  write the `nudges` array by hand. See CONTRACT.md for the mapping.
- **A promised reminder time** comes from `nextReminderAt` in
  `@/utils/notifications`, the scheduler's own arithmetic.
- **Write errors must be surfaced**, never swallowed into `console.error`. Use
  `describeWriteError(e, 'save' | 'delete' | 'import')` from `@/utils/loadError`
  and never clear the user's input on failure. Read failures must show
  `loadError` + retry: an empty list after a failed load is "could not read",
  not "you have nothing".
- **Never save over a list that could not be read.** `birthdayStore` keeps the
  unreadable text aside and throws `StoreReadError`; writes stay blocked until a
  load succeeds.
- **i18n:** all user-facing strings go through `t('key')` with entries in both
  `en.json` and `tr.json`. Counts use `_one` / `_other` plural keys. Helper
  scripts: `scripts/{add-i18n,find-untranslated,translate-manual}.ts`.
- **Theming:** `useTheme()` gives `{ c, mode, pref, setPref, cardShadow,
  floatShadow }`. `c` is the active semantic `Palette` (see `src/theme/tokens.ts`;
  light + dark both first-class, swapped at runtime). Never hardcode hex in a
  component; use palette tokens. `accent` (calendar red) is reserved for the day
  itself, and `accentFill` for an important birthday's page, printed on in `onAccent` and `onAccentInk`; primary actions use `inverse`.
- **Type:** use `<Txt variant="…">` with the variants in `src/theme/type.ts`.
  Numerals (`numeralHero`, `numeral`, `numeralSmall`, `leafMonth`) use Barlow
  Condensed; everything else uses the system font. No uppercase labels.

## Testing

Jest with the `jest-expo` preset; setup in `jest.setup.js`. Tests are
**logic-level only**. They live in `src/utils/__tests__/` and cover dates,
importance, notifications, the next-reminder calculation, search, the on-device
store and the backup format. Screens and write/read-error handling are **not**
covered by tests (CONTRACT.md lists what to preserve by hand).

## Environment

No environment variables, keys or `.env` are needed. Nothing is fetched at
runtime.
