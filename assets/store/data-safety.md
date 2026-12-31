# Play Console: form answers

Checked against the code of version 3.3.0. Review again if a dependency or a
permission changes.

## Data safety

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | No |

Why: Google counts data as collected when the app sends it off the device. The
list lives in AsyncStorage on the phone; the app has no server and makes no
network requests of its own. Contacts are read on the device and never sent. A
backup leaves the phone only when the user shares it themselves. Events the user
adds to their calendar are synced by that calendar's own account, if it has one. Android's own
backup is run by the system into the user's Google account.

`INTERNET` is in the manifest because React Native adds it.

## App content

| Section | Answer |
|---|---|
| Privacy policy | https://erensuner.github.io/birthleaf/privacy-policy.html |
| Ads | No ads |
| App access | All functionality is available without special access |
| Target audience | 13 and over (the policy says the app is not directed at children under 13) |
| News, health, finance, government | No |
| Account deletion | Not applicable: the app has no accounts |

## Permissions, if asked

**READ_CONTACTS**: The user taps "Import from contacts" in settings to add the
birthdays already saved in their address book. The app reads names and birthdays
once, on the device, and stores only the contacts that have a birthday. Nothing
is sent anywhere. Picking contacts one at a time does not serve this: the user
would have to know which of them have a birthday saved. The app works fully
without the permission.

**READ_CALENDAR, WRITE_CALENDAR**: The user taps "Add to phone calendar" in
settings to copy their list into the phone's calendar as yearly all-day events.
Read access is needed to find a calendar to write to and the events added
earlier, to update or remove them.

**SCHEDULE_EXACT_ALARM**: Birthday reminders arrive at a minute the user chose,
such as 00:00 as the birthday begins. The user grants it in system settings;
without it reminders still arrive, possibly a few minutes late.

`WRITE_CONTACTS` is blocked in `app.json`; the app never changes contacts.

## Before the first release

- A personal developer account created after 13 November 2023 needs a closed
  test with at least 12 testers opted in for 14 days in a row before it can apply
  for production:
  https://support.google.com/googleplay/android-developer/answer/14151465
- Google is tightening the contacts permission in 2027. Check Policy deadlines in
  Play Console before raising the target SDK above 36.
