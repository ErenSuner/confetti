import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Txt } from './Txt';
import { WHEEL_EDGE, WHEEL_HEIGHT, WHEEL_ITEM, WheelColumn, type WheelOption } from './DateWheel';
import { MINUTE_STEP, type TimeOfDay } from '@/utils/reminderTime';

const HOURS: WheelOption[] = Array.from({ length: 24 }, (_, h) => ({ value: h, label: String(h).padStart(2, '0') }));
const MINUTES: WheelOption[] = Array.from({ length: 60 / MINUTE_STEP }, (_, i) => {
  const m = i * MINUTE_STEP;
  return { value: m, label: String(m).padStart(2, '0') };
});

// Hours and minutes as two wheels, in the same hand as the date wheel.
export function TimeWheel({ value, onChange }: { value: TimeOfDay; onChange: (next: TimeOfDay) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();

  // A stored minute off the wheel's steps is shown on the nearest one below.
  const minute = value.minute - (value.minute % MINUTE_STEP);

  return (
    <View>
      <View style={styles.labels}>
        <Txt variant="caption" color={c.faint} style={styles.label}>
          {t('hour')}
        </Txt>
        <View style={styles.colon} />
        <Txt variant="caption" color={c.faint} style={styles.label}>
          {t('minute')}
        </Txt>
      </View>
      <View style={styles.wheels}>
        <View pointerEvents="none" style={[styles.band, { backgroundColor: c.surfaceAlt }]} />
        <WheelColumn
          style={styles.column}
          options={HOURS}
          value={value.hour}
          onChange={(hour) => onChange({ hour, minute })}
          label={t('hour')}
        />
        <View style={styles.colon} pointerEvents="none">
          <Txt variant="body" color={c.text}>
            :
          </Txt>
        </View>
        <WheelColumn
          style={styles.column}
          options={MINUTES}
          value={minute}
          onChange={(next) => onChange({ hour: value.hour, minute: next })}
          label={t('minute')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', marginBottom: 4 },
  label: { flex: 1, textAlign: 'center' },
  wheels: { flexDirection: 'row', height: WHEEL_HEIGHT, alignItems: 'stretch' },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: WHEEL_EDGE,
    height: WHEEL_ITEM,
    borderRadius: radius.sm,
  },
  column: { flex: 1, height: WHEEL_HEIGHT },
  colon: { width: 16, alignItems: 'center', justifyContent: 'center' },
});
