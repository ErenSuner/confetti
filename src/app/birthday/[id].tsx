import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useClose } from '@/utils/useClose';

import { fromStoredDate } from '@/components/BirthdayForm';
import { BirthdaySheet } from '@/components/BirthdaySheet';
import { Button } from '@/components/Button';
import { ListRow, ListSection } from '@/components/List';
import { HeaderAction, ScreenHeader } from '@/components/ScreenHeader';
import { Txt } from '@/components/Txt';
import { useBirthdays } from '@/context/BirthdaysContext';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { LEVEL_EARLY_LEAD } from '@/utils/importance';
import { useReminderTime } from '@/utils/reminderPreference';

export default function EditBirthday() {
  const { t } = useTranslation();
  const close = useClose();
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getBirthday, updateBirthday, deleteBirthdayWithUndo } = useBirthdays();
  // The time older versions shared between every birthday: what a birthday
  // saved before it had its own time is still reminded at.
  const [sharedTime] = useReminderTime();

  const live = getBirthday(String(id));
  // Kept so the sheet can close on the birthday it showed: a deletion hides it
  // from the list at once, while this screen is still sliding away.
  const [shown] = useState(live);
  const [leaving, setLeaving] = useState(false);
  const birthday = live ?? (leaving ? shown : undefined);

  // Reached by a stale link, or after the birthday was deleted from under this
  // screen. Nothing to edit, so say so rather than showing a blank form.
  if (!birthday) {
    return (
      <View style={[styles.root, { backgroundColor: c.bg }]}>
        <ScreenHeader sheet title={t('edit_birthday')} left={<HeaderAction label={t('back')} onPress={() => close()} />} />
        <View style={styles.missing}>
          <Txt variant="body" color={c.muted}>
            {t('birthday_not_found')}
          </Txt>
          <Button label={t('back')} variant="secondary" onPress={() => close()} style={styles.missingButton} />
        </View>
      </View>
    );
  }

  // No confirmation dialog: the undo window is the confirmation, and it does
  // not make the user answer a question about something they have not done yet.
  const remove = () => {
    setLeaving(true);
    deleteBirthdayWithUndo(birthday);
    close();
  };

  return (
    <BirthdaySheet
      title={t('edit_birthday')}
      initial={{
        name: birthday.name,
        date: fromStoredDate(birthday.originalDate),
        important: birthday.importance === 'high',
        earlyLead: birthday.earlyLead ?? LEVEL_EARLY_LEAD[birthday.importance],
        time: birthday.reminderTime ?? sharedTime,
      }}
      onSave={(saved) => updateBirthday(birthday.id, saved)}
      footer={
        <ListSection>
          <ListRow label={t('delete_birthday')} destructive onPress={remove} chevron={false} />
        </ListSection>
      }
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  missing: { padding: spacing.page, gap: spacing.lg },
  missingButton: { alignSelf: 'flex-start' },
});
