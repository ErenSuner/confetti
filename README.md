# Birthleaf

A private mobile app that remembers birthdays. You add a name and a date; it
tells you before the day arrives. That is the whole product.

Everything stays on the phone. There is no account, no server, no analytics and
no crash reporting: the list lives in the device's own storage and reminders are
scheduled locally. The app works in airplane mode from the first launch.

It is deliberately small. It used to track people with relationships and photos,
notes and gift ideas, special days, personal events, weekly routines and shared
holidays, behind an account on Supabase. All of that was removed, because the
app was doing eleven things adequately and the one thing badly.

Built with Expo (SDK 54) and React Native. iOS, Android, and a static web
export.

## Getting started

```bash
npm install
npm start          # then press i / a, or scan the QR code
```

No `.env` and no keys are needed.

## Commands

```bash
npm start            # expo start
npm run ios          # / android / web
npm test             # jest
npm run test:watch
npm run lint         # expo lint
npx tsc --noEmit     # typecheck
```

Three gates, all of which must pass before any change is finished:

```bash
npx tsc --noEmit
npx jest
npx eslint src --ext .ts,.tsx
```

## Your data

The list is one JSON document in AsyncStorage under `birthleaf.birthdays.v1`
(`localStorage` on web). Uninstalling the app deletes it.

**Back it up.** Settings → Data → Share backup sends the whole list as text
through the share sheet. Keep it in Notes, mail or a drive. Restore by pasting
that text into the same screen. Restoring only adds birthdays; it never removes
or replaces any, and it skips ones that are already there.

**Coming from the Supabase build.** Installed over the old app (same package
name, same signing key), the first launch moves the old build's offline copy of
the list into the new store and removes the old cache and session keys. Nothing
to do. If that copy is missing, export the old table from the Supabase SQL
editor and paste the JSON into Restore:

```sql
select name, date, nudges from simple_birthdays;
```

## Releasing

Builds go through EAS: `npm run build:preview` (internal APK),
`npm run build:production` (app bundle), `npm run submit:production`, which
uploads to the Play `internal` track. No build secrets are needed.

**The version lives in `app.json`.** `eas.json` sets
`appVersionSource: "local"`, so `expo.version` is the version that ships and
`expo.android.versionCode` is the build number; `autoIncrement` bumps the latter
on production builds.

The icon set is generated rather than drawn by hand:

```bash
node scripts/generate-icons.js   # rewrites every PNG in assets/images
```

The privacy policy is served by GitHub Pages from `docs/` on the **`main`**
branch. Editing it on a feature branch changes nothing that anyone can see:
merge to `main` before submitting a release.

## How it is laid out

The app is split so that the interface can be replaced without disturbing the
logic underneath. Date arithmetic, notification scheduling, the on-device store
and the backup format all live outside the screens.

```
src/app/**         screens and navigation (expo-router, typed routes)
                   index (home), birthday/new, birthday/[id],
                   settings/index, settings/backup
src/components/**  UI components (Leaf, BirthdayRow, BirthdaySheet,
                   BirthdayForm, DateWheel, List, Segmented, ...)
src/theme/**       palette, type scale, ThemeContext (light + dark)

src/context/**     BirthdaysContext, UndoContext
src/lib/**         i18n
src/utils/**       dates, importance, notifications, birthdayStore, backup,
                   loadError, reminderPreference, search
src/locales/**     en.json + tr.json
```

Screens never touch storage and never format a date by hand. If a screen needs
something the logic layer does not provide, the logic layer grows. It does not
get reached around.

A birthday's reminder is set by importance rather than by picking lead times:
low means the morning of, medium adds three days' warning, high adds a week. The
level is stored as the reminder presets it means, which is documented in
`CONTRACT.md`.

## Read these before changing anything

- **`CONTRACT.md`**: what may be rewritten, what must be left alone, the
  Context APIs, the storage rules and the components that have to stay mounted.
  The most important file in the repo.
- **`FEATURES.md`**: what the app does, how it should feel, and the current
  design. The product brief.
- **`CLAUDE.md`**: the same ground, condensed for AI assistants.

## Testing

Jest with the `jest-expo` preset. The tests are logic-level only and live in
`src/utils/__tests__/`: date arithmetic, importance round-tripping, notification
planning and scheduling, the next-reminder calculation, search, the on-device
store (including the migration and the unreadable-list guard) and the backup
format. Screens are not covered; `CONTRACT.md` lists the behaviours to preserve
by hand.

## Licence

See `LICENSE`.
