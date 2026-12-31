# Birthleaf: complete feature inventory

A brief for the interface.

This document describes **what the app does** and **what information needs a
home**. It deliberately does not defend the current layout. Hierarchy, screen
boundaries and navigation are all open. The current arrangement is one
solution, not a requirement.

---

## 1. What the app is

**Birthleaf remembers birthdays, so you don't have to.**

That is the whole product. Not a CRM, not a calendar, not a contacts app, not a
productivity tool. There is no inbox, no streak, no completion rate, no notes,
no photographs. The emotional register is closer to a friend nudging you than to
a dashboard.

It used to be much bigger: people with relationships and photos, notes and gift
ideas, personal events, weekly routines, shared holidays, accounts and a server.
All of it was removed. The app was doing eleven things adequately and the one
thing badly. Now it does one thing.

**How it is actually used:** rarely, and always because a notification arrived.
The user is told a birthday is coming, they act on it in the world, and they
close the app. The other kind of session is adding a birthday they just learned
about, which takes fifteen seconds. Nothing else should take longer.

**Who it is for:** one person, on one phone. There is no account, no sign-in, no
sharing and no server. Everything the app knows stays on the device.

---

## 2. The thing the app knows about

One object.

**Birthday**: a name, a date, and how much it matters.

- **Name**: free text. Whatever the user calls this person.
- **Date**: day and month, required. Year optional; without it there is no age.
- **Important**: yes or no. An important birthday stands out: its leaf
  and its widget are red all over with confetti and fine black calendar print
  (holes, a rule, the month as a full grid of dots with the day marked), its list row says "Important",
  and its notifications carry a picture (Android).
- **First reminder**: on the day, one or three days, one, two or three weeks, or
  a month before. Open to every birthday, important or not.

Nothing else. No photo, no emoji, no relationship, no phone number, no notes.
Anything the user wants to remember beyond the date belongs in a different app.

---

## 3. Every capability

**Adding**: name, date, importance, first reminder. One sheet, one button.

**Editing**: the same sheet with the values filled in, plus delete.

**Deleting**: immediate, with five seconds of undo. Never a confirmation
dialog; the undo is the confirmation.

**Browsing**: a single chronological list, soonest first, grouped by month. The
next birthday is given more room than the rest, because it is the one thing the
user came to see. A search field appears once the list is long enough to need
one.

**Age**: when a year was given, the list, the next-birthday leaf and the widget
say what age this one turns. When it was skipped, none of them mentions age.
Notifications never do: a yearly reminder says the same thing every year, so an
age in it would be wrong from the second year on.

**Reminding**: the job the app exists to do. The day itself always fires,
whatever else is set. The first reminder adds an earlier warning, and importance
adds more on the way to the day:

| Birthday | Reminders |
|---|---|
| Ordinary | The chosen first reminder, and at the reminder time on the day |
| Important | The chosen first reminder, a week and three days before (when closer than the first), at 00:00 as the day begins, and at the reminder time on the day |

Reminders arrive at the birthday's reminder time, chosen on the form: 00:00, the
first moment of the birthday; 09:00, which a new birthday starts on; or a custom
time in five-minute steps. The extra 00:00 one important birthdays get keeps its
own time. At a reminder time of 00:00 the two day-of reminders are one, and the
reminders days ahead arrive at 09:00, not in the middle of the night. They are scheduled on the
device; nothing is pushed from a server. There is a master switch in settings to turn them off
entirely, a warning if the operating system has denied permission, and on
Android a row to allow exact alarms while they are off, since without them a
reminder can come a few minutes late.

**Backup**: the whole list as a short piece of text, sent through the system
share sheet (to Notes, mail, a drive). Restoring means pasting that text back.
Restoring only adds; it never removes or replaces what is already on the phone,
and it skips birthdays that are already there. On Android the app also allows
the operating system's own backup (allowBackup), so with "Back up to Google" on,
the list comes back on a new phone set up with the same account. The app adds
no backup of its own: a copy kept on the same phone would be lost with it.

**Phone calendar**: on request, the list is written into the phone's calendar:
one all-day event per birthday, repeating yearly, with no alarms (the app already
reminds). It goes into the main calendar the phone has, which may be one that
syncs, such as Google's; only a phone without any gets one named Birthleaf.
Exporting again replaces the events; removing takes away exactly what was added.

**Home screen widget** (Android): the next birthday as a small calendar leaf.
When the widget is wide enough, the leaf is a square card with the next few
beside it. Tapping it opens
the app. It redraws when the list changes, at midnight, and every half hour, so the
day turns over with the app closed.

**Preferences**: language (Turkish, English) and theme (system, light, dark).

---

## 4. Screens

| Screen | What it is |
|---|---|
| Home | The list of birthdays. The only main screen. |
| Add / Edit birthday | A sheet: name, date, importance, first reminder |
| Settings | Reminders and their time, theme, language, data, calendar |
| Backup | Share a backup, restore from one |

There is no welcome screen and no sign-in. The app opens on the list.

---

## 5. States the design must handle

- **Empty**: no birthdays yet. This is the first thing a new install shows, and
  it is the app's only chance to explain itself.
- **Write failed**: the disk is full, or the list could not be read. Saving a
  birthday does not queue. It surfaces an error, and what the user typed stays
  on screen.
- **Load failed**: the stored list could not be read. An error with a retry.
  Never dressed up as an empty state, and the unreadable copy is kept aside
  rather than overwritten.
- **Undo**: five seconds after a delete.
- **Saved**: after adding or editing, a short notice that the app has taken the
  job on, with when the next reminder will fire.
- **Permission denied**: notifications are switched off at the OS level. The
  app's whole promise is broken; say so clearly.
- **Reminders off**: the master switch is off. Say so where a reminder would
  otherwise be promised.
- **In progress**: loading, restoring.

---

## 6. Technical constraints

- React Native via Expo SDK 54. iOS and Android are the real targets; web is a
  static export that should not crash.
- No network dependency. The app must work in airplane mode from first launch.
- Shadows behave differently on the two platforms. Use `cardShadow` /
  `floatShadow` from the theme rather than raw shadow props.
- Words use the system font. Numerals use Barlow Condensed, bundled with the
  app through `@expo-google-fonts`.
- Icons are Ionicons via `@expo/vector-icons`.
- `react-native-reanimated` is available and used by the segmented control and
  the list.
- Design for 375pt wide. Respect OS text scaling.
- Light and dark both ship.

---

## 7. Hard-won details worth keeping

Behaviours that were fixed after they went wrong. A rewrite should not
reintroduce them.

- Rows that move between positions should travel, not teleport
- A date picker must not be able to offer the 31st of February. Capping the day
  list to the chosen month is cheaper than validating afterwards
- A secondary action must not be visually louder than the primary one. A filled
  "add" button once outshouted "Done"
- "Turning 36" belongs only where a year was given, and the message is rewritten
  each year rather than baked in once
- A long unbroken name must not push out of its row. Let the text container
  shrink
- An empty state after a failed load must not read as an empty state
- A list that could not be read must never be saved over. That would turn a
  read error into data loss
- A repeating yearly notification cannot carry an age, because the operating
  system will read the same text out every year. Only dated reminders may.
- Reminders must not be scheduled before permission has actually been granted,
  and the schedule must be retried once it is. The permission prompt and the
  first data load run on different timelines, and whichever loses the race, the
  user must not end up with nothing booked
- A run that failed to book its reminders must not be remembered as a run that
  succeeded, or the retry never happens
- A lead time worked out in a leap year lands on a different day than the same
  lead time in a common year. A repeating yearly slot cannot hold both, so it is
  always worked out in a common year. The answer must not depend on when the
  app was last opened
- A promised reminder time must come from the scheduler's own arithmetic, not
  from adding days in the screen, or the promise and the notification disagree
- A reminder date in a later year must say the year
- An animation belongs to a style property, never inside an expression:
  `width: base + withSpring(x)` turns the animation into a string and the
  element freezes at its last good value
- A sheet that is closing after a delete must not flash "not found" on its way
  out

---

## 8. How it should feel

One sentence governs everything below:

> **The user should never feel that they are the one doing the remembering.**

Most reminder apps run on anxiety: red badges, overdue counts, unread dots,
streaks. They make you feel behind so that you come back. Birthleaf is the
opposite. The user hands over the worry and gets on with their life.

### Trust, not vigilance

- No badges, no unread counts, no "3 overdue". Nothing that says you are behind.
- Nothing is ever *missed*. A date that has passed is simply past.
- A countdown is anticipation, not a deadline. Three days away is a nice thing
  approaching, not a clock running out.
- **When something is saved, show that the app has taken the job on.** The
  reassurance is the product.
- Let the mechanism be quietly visible: that reminders are armed, and when they
  will arrive. The importance control in the form shows the next reminder time
  as it changes. It is not a setting; it is the user watching the promise being
  made.
- **One exception, and it should be loud:** if notification permission is
  denied, the promise cannot be kept. That is the only alarm this app earns.

### Obvious, not explained

- Very little text. Labels, not paragraphs.
- Every action visible. Nothing important hidden behind a long-press.
- One clear primary action per screen.
- **If a screen needs a paragraph to explain itself, the screen is wrong.** The
  fix is a better arrangement, not shorter prose.
- A first-time user should be able to work out what to do without reading.

### Fluid, with small delights

- Things move rather than appear and disappear.
- Navigation should feel continuous, not like slides being swapped.
- Motion should *mean* something. Good places: a new birthday sliding into the
  list, the segmented control settling onto a stop, the date wheel snapping to a
  day.
- Bad places: form fields, settings rows, error messages. Movement there reads
  as sluggishness.
- Playful, not cartoonish. One well-timed spring beats five bouncy ones. The
  target is "quietly charming", not "fun app for kids".

### Light and dark, both first-class

Both themes ship together. Neither is an afterthought or an inversion done
badly. The palette must hold up either way.

---

## 9. The current design

A tear-off desk calendar. The screen is a neutral grey desk; birthdays sit on
white leaves. One colour, calendar red, is reserved for the day itself (the
month on a leaf, today's numeral) and for delete. Everything else is greyscale.

- **The leaf** (`Leaf.tsx`) is the one memorable element: perforations along the
  top, the month in red, a very large condensed numeral, the weekday. It shows
  the next birthday on the home screen and today's date in the empty state.
- **The list** is grouped by month. Each row has a narrow date column (numeral
  and short weekday), then the name, the age, and the countdown.
- **Type**: system font for words, Barlow Condensed for numerals only. Sentence
  case section titles. No uppercase labels, no middle-dot meta lines.
- **Surfaces** are flat. No gradients. Shadows only on things that float: the
  add button and the notices.
- **The add button** and primary buttons use the inverse surface (near-black in
  light, near-white in dark), not the red. Red never means "go".
- **The date** is entered on an inline three-column wheel (day, month, year),
  with "no year" as the first year option.

---

## 10. What the design is free to change

Everything visual and structural: which information lives on which screen, how
the date is entered, navigation patterns, the entire palette, type scale,
spacing rhythm and shape language.

What must not change is the size of the app. Every capability in section 3 needs
somewhere to live and every state in section 5 needs a design. Nothing outside
section 3 gets built. A feature that is merely useful is still a feature this
app does not want.
