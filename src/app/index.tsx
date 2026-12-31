import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { BirthdayRow, ROW_TEXT_INSET } from '@/components/BirthdayRow';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { showHeld } from '@/components/HeldNotice';
import { Icon } from '@/components/Icon';
import { Leaf } from '@/components/Leaf';
import { ListSection } from '@/components/List';
import { Txt } from '@/components/Txt';
import { useBirthdays } from '@/context/BirthdaysContext';
import type { SimpleBirthday } from '@/data/mock';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { daysLongLabel } from '@/utils/countdownLabel';
import { ContactsPermissionError } from '@/utils/contactsImport';
import { formatMonthHeading, formatReminderMoment, monthKey, nextOccurrenceDate } from '@/utils/dates';
import { describeWriteError } from '@/utils/loadError';
import { nextReminderAt } from '@/utils/notifications';
import { useNotificationPermission } from '@/utils/notificationPermission';
import { useReminderTime, useRemindersEnabled } from '@/utils/reminderPreference';
import { matchesQuery } from '@/utils/search';

// Below this the whole list fits on one screen, and a search box over it is a
// control that can only ever hide things.
const SEARCH_FROM = 8;

type MonthGroup = { key: string; title: string; items: SimpleBirthday[] };

function groupByMonth(list: SimpleBirthday[]): MonthGroup[] {
  const groups: MonthGroup[] = [];
  for (const birthday of list) {
    const date = nextOccurrenceDate(birthday.originalDate);
    const key = monthKey(date);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, title: formatMonthHeading(date), items: [] };
      groups.push(group);
    }
    group.items.push(birthday);
  }
  return groups;
}

// The next birthday, given the room it deserves: a page of the calendar turned
// to its day. On the day itself the figure turns red and the countdown simply
// says so. An important birthday's page is red, so its words are printed white.
function NextLeaf({ birthday, onPress }: { birthday: SimpleBirthday; onPress: () => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const [remindersOn] = useRemindersEnabled();
  const [time] = useReminderTime();
  const isToday = birthday.daysAway === 0;
  const important = birthday.importance === 'high';
  const muted = important ? c.onAccentMuted : c.muted;
  const faint = important ? c.onAccentMuted : c.faint;
  const ownTime = birthday.reminderTime ?? time;
  const reminder =
    remindersOn && !isToday
      ? nextReminderAt(birthday.originalDate, birthday.importance, new Date(), birthday.earlyLead, ownTime)
      : null;

  return (
    <Animated.View entering={FadeInDown.duration(360)}>
      <Leaf
        date={nextOccurrenceDate(birthday.originalDate)}
        highlight={isToday}
        festive={isToday || important ? birthday.id : undefined}
        important={important}
        onPress={onPress}
        accessibilityLabel={[birthday.name, daysLongLabel(birthday.daysAway), important && t('important')]
          .filter(Boolean)
          .join(', ')}
      >
        <Txt variant="title" color={important ? c.onAccent : c.text} numberOfLines={2}>
          {birthday.name}
        </Txt>
        <View style={styles.leafMeta}>
          <Txt variant="calloutStrong" color={important ? c.onAccent : isToday ? c.accent : c.text}>
            {isToday ? t('birthday_today') : daysLongLabel(birthday.daysAway)}
          </Txt>
          {birthday.turningAge ? (
            <Txt variant="callout" color={muted}>
              {t('turns_age', { age: birthday.turningAge })}
            </Txt>
          ) : null}
          {important ? (
            <Txt variant="callout" color={muted}>
              {t('important')}
            </Txt>
          ) : null}
        </View>
        {reminder ? (
          <View style={styles.leafReminder}>
            <Icon name="notifications-outline" size={14} color={faint} />
            {/* One line whatever the language: a long date is set a little smaller. */}
            <Txt
              variant="footnote"
              color={faint}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={styles.leafReminderText}
            >
              {t('next_reminder', { when: formatReminderMoment(reminder) })}
            </Txt>
          </View>
        ) : null}
      </Leaf>
    </Animated.View>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (next: string) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const ref = useRef<TextInput>(null);

  return (
    <Pressable
      onPress={() => ref.current?.focus()}
      style={[styles.search, { backgroundColor: c.surfaceAlt }]}
      accessibilityRole="search"
    >
      <Icon name="search" size={17} color={c.muted} />
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChange}
        placeholder={t('search')}
        placeholderTextColor={c.muted}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="never"
        style={[styles.searchInput, { color: c.text }]}
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChange('')} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('clear')}>
          <Icon name="close-circle" size={17} color={c.faint} />
        </Pressable>
      )}
    </Pressable>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { c, floatShadow } = useTheme();
  const { birthdays, loading, loadError, refreshBirthdays, importFromContacts } = useBirthdays();
  const permission = useNotificationPermission();
  const [query, setQuery] = useState('');
  const [importingContacts, setImportingContacts] = useState(false);

  const importContactsFromEmpty = async () => {
    if (importingContacts) return;
    setImportingContacts(true);
    try {
      const { found, added, skipped } = await importFromContacts();
      if (found === 0) {
        showHeld(t('contacts_none_title'), t('contacts_none_detail'));
      } else if (added > 0) {
        showHeld(
          t('restore_added', { count: added }),
          skipped > 0 ? t('restore_skipped', { count: skipped }) : undefined,
        );
      } else {
        showHeld(t('restore_nothing'));
      }
    } catch (e) {
      if (e instanceof ContactsPermissionError) {
        showHeld(t('contacts_failed_title'), t('contacts_permission_denied'));
      } else {
        showHeld(t('contacts_failed_title'), describeWriteError(e, 'import'));
      }
    } finally {
      setImportingContacts(false);
    }
  };

  // Rows that mount after the first paint are new arrivals and fade in; the
  // ones there from the start are simply there.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSettled(true), 400);
    return () => clearTimeout(id);
  }, []);

  const searching = query.trim().length > 0;
  const next = birthdays[0];
  const groups = useMemo(() => groupByMonth(birthdays.slice(1)), [birthdays]);
  const results = useMemo(
    () => (searching ? birthdays.filter((b) => matchesQuery(b.name, query)) : []),
    [birthdays, query, searching],
  );

  const open = (b: SimpleBirthday) => router.push(`/birthday/${b.id}`);
  const add = () => router.push('/birthday/new');

  // A failed read is not an empty list. Whatever did load stays on screen
  // under the banner, and the empty state stays away.
  const isEmpty = birthdays.length === 0 && !loading && !loadError;

  const row = (b: SimpleBirthday) => (
    <Animated.View key={b.id} layout={LinearTransition.duration(220)} entering={settled ? FadeIn.duration(220) : undefined}>
      <BirthdayRow birthday={b} onPress={() => open(b)} />
    </Animated.View>
  );

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.page}>
          <View style={styles.header}>
            <Txt variant="largeTitle" accessibilityRole="header">
              {t('birthdays')}
            </Txt>
            <Pressable
              onPress={() => router.push('/settings')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('settings')}
              style={({ pressed }) => [styles.iconButton, { backgroundColor: c.surfaceAlt }, pressed && { opacity: 0.6 }]}
            >
              <Icon name="settings-outline" size={20} color={c.text} />
            </Pressable>
          </View>

          {/* The one alarm this app earns: without permission the promise
              cannot be kept, and nothing else would ever say why. */}
          {permission.status === 'denied' && (
            <Pressable
              onPress={permission.request}
              accessibilityRole="button"
              style={({ pressed }) => [styles.alarm, { backgroundColor: c.dangerWash }, pressed && { opacity: 0.8 }]}
            >
              <Icon name="notifications-off-outline" size={20} color={c.danger} />
              <View style={styles.alarmText}>
                <Txt variant="calloutStrong" color={c.danger}>
                  {t('permission_off_title')}
                </Txt>
                <Txt variant="footnote" color={c.danger}>
                  {t('permission_off_body')}
                </Txt>
              </View>
            </Pressable>
          )}

          {loadError ? <FormError message={loadError} onRetry={refreshBirthdays} /> : null}

          {birthdays.length >= SEARCH_FROM && <SearchField value={query} onChange={setQuery} />}

          {searching ? (
            results.length > 0 ? (
              <ListSection inset={ROW_TEXT_INSET}>{results.map(row)}</ListSection>
            ) : (
              <Txt variant="callout" color={c.muted} style={styles.noResults}>
                {t('no_results', { query: query.trim() })}
              </Txt>
            )
          ) : (
            <>
              {next ? <NextLeaf birthday={next} onPress={() => open(next)} /> : null}

              {groups.map((group) => (
                <ListSection key={group.key} title={group.title} inset={ROW_TEXT_INSET}>
                  {group.items.map(row)}
                </ListSection>
              ))}
            </>
          )}

          {/* The first thing most people see, and the only chance to explain
              the app: today's page, blank, with the one thing to do. */}
          {isEmpty && (
            <Animated.View entering={FadeInDown.duration(360)}>
              <Leaf date={new Date()}>
                <Txt variant="title">{t('empty_title')}</Txt>
                <Txt variant="callout" color={c.muted}>
                  {t('empty_body')}
                </Txt>
                <View style={styles.emptyActions}>
                  <Button label={t('add_birthday')} icon="add" onPress={add} />
                  {Platform.OS !== 'web' ? (
                    <Button
                      label={t('contacts_import')}
                      variant="secondary"
                      busy={importingContacts}
                      onPress={importContactsFromEmpty}
                    />
                  ) : null}
                </View>
              </Leaf>
            </Animated.View>
          )}
        </View>
      </ScrollView>

      {!isEmpty && (
        <Pressable
          onPress={add}
          accessibilityRole="button"
          accessibilityLabel={t('add_birthday')}
          style={({ pressed }) => [
            styles.fab,
            floatShadow,
            { backgroundColor: c.inverse, bottom: insets.bottom + spacing.xl },
            pressed && { transform: [{ scale: 0.94 }] },
          ]}
        >
          <Icon name="add" size={30} color={c.onInverse} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: spacing.page },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -spacing.sm,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alarm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  alarmText: { flex: 1, gap: 2 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md - 2,
    paddingHorizontal: spacing.md,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 16, padding: 0 },
  leafMeta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: 2 },
  leafReminderText: { flexShrink: 1 },
  leafReminder: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  noResults: { textAlign: 'center', paddingTop: spacing.xxl },
  emptyActions: { marginTop: spacing.lg, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fab: {
    position: 'absolute',
    right: spacing.page,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
