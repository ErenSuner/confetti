import { useTranslation } from 'react-i18next';
import { BirthdaySheet } from '@/components/BirthdaySheet';
import { useBirthdays } from '@/context/BirthdaysContext';
import { DEFAULT_EARLY_LEAD } from '@/utils/importance';
import { DEFAULT_REMINDER_TIME } from '@/utils/reminderTime';
import { maybeRequestStoreReview } from '@/utils/storeReview';

export default function NewBirthday() {
  const { t } = useTranslation();
  const { birthdays, addBirthday } = useBirthdays();

  return (
    <BirthdaySheet
      title={t('new_birthday')}
      autoFocus
      initial={{
        name: '',
        date: null,
        important: false,
        earlyLead: DEFAULT_EARLY_LEAD,
        time: DEFAULT_REMINDER_TIME,
      }}
      onSave={async (saved) => {
        await addBirthday(saved);
        maybeRequestStoreReview(birthdays.length + 1);
      }}
    />
  );
}
