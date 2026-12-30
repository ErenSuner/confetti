import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Confetti } from './Confetti';
import { Icon } from './Icon';
import { Txt } from './Txt';

// The one setting that changes how a birthday looks, so it shows what it does:
// a pale red card that turns into the solid red, confetti-strewn page the
// birthday will have on the home screen.
export function ImportantCard({ value, onChange }: { value: boolean; onChange: (next: boolean) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const ink = value ? c.onAccent : c.accent;

  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={t('important')}
      accessibilityHint={t('important_detail')}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: value ? c.accentFill : c.accentWash },
        pressed && { transform: [{ scale: 0.985 }] },
      ]}
    >
      {value ? (
        <View pointerEvents="none" style={styles.confetti}>
          <Confetti seed="important" onAccent count={14} area={{ left: 0, right: 1, top: 0.06, bottom: 0.94 }} />
        </View>
      ) : null}
      <Icon name={value ? 'star' : 'star-outline'} size={26} color={ink} />
      <View style={styles.text}>
        <Txt variant="title" color={ink}>
          {t('important')}
        </Txt>
        <Txt variant="footnote" color={value ? c.onAccentMuted : c.text}>
          {t('important_detail')}
        </Txt>
      </View>
      {/* Drawn rather than a system Switch: the whole card is the control. */}
      <View style={[styles.track, { backgroundColor: value ? c.onAccent : c.surface, borderColor: ink }]}>
        <View style={[styles.thumb, { backgroundColor: value ? c.accentFill : c.accent }, value && styles.thumbOn]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    borderRadius: radius.leaf,
    overflow: 'hidden',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  // Only the strip around the switch, clear of the words.
  confetti: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 92 },
  text: { flex: 1, minWidth: 0, gap: 2, marginRight: spacing.lg },
  track: { width: 50, height: 30, borderRadius: radius.full, borderWidth: 2, padding: 3, justifyContent: 'center' },
  thumb: { width: 20, height: 20, borderRadius: radius.full },
  thumbOn: { alignSelf: 'flex-end' },
});
