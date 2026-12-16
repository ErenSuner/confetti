import { useTranslation } from 'react-i18next';
import { BirthdaySheet } from '@/components/BirthdaySheet';
import { useBirthdays } from '@/context/BirthdaysContext';
import { DEFAULT_EARLY_LEAD, DEFAULT_IMPORTANCE } from '@/utils/importance';

export default function NewBirthday() {
  const { t } = useTranslation();
  const { addBirthday } = useBirthdays();

  return (
    <BirthdaySheet
      title={t('new_birthday')}
      autoFocus
      initial={{ name: '', date: null, importance: DEFAULT_IMPORTANCE, earlyLead: DEFAULT_EARLY_LEAD }}
      onSave={addBirthday}
    />
  );
}
