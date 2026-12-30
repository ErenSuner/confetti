import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Rect } from '@/theme/confetti';
import { radius, redPaper, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Confetti } from './Confetti';
import { Icon } from './Icon';
import { Txt } from './Txt';

// The strip confetti falls in, at the right end of the card, and the switch in
// the middle of it.
const STRIP = 76;
const TRACK = { width: 40, height: 24 };

// The one setting that changes how a birthday looks, so it shows what it does:
// a pale red card that turns into the solid red, confetti-strewn page the
// birthday will have on the home screen.
export function ImportantCard({ value, onChange }: { value: boolean; onChange: (next: boolean) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  // Once the card has been measured, so no piece is half hidden by the switch.
  const [height, setHeight] = useState<number | null>(null);
  const avoid = useMemo<Rect[] | null>(
    () =>
      height === null
        ? null
        : [{ x: STRIP - spacing.lg - TRACK.width, y: (height - TRACK.height) / 2, ...TRACK }],
    [height],
  );
  const ink = value ? c.onAccent : c.accent;

  return (
    <Pressable
      onPress={() => onChange(!value)}
      onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={t('important')}
      accessibilityHint={t('important_detail')}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: value ? c.accentFill : c.accentWash },
        value && { experimental_backgroundImage: redPaper(c) },
        pressed && { transform: [{ scale: 0.985 }] },
      ]}
    >
      {value && avoid ? (
        <View pointerEvents="none" style={styles.confetti}>
          <Confetti seed="important" count={9} avoid={avoid} />
        </View>
      ) : null}
      <Icon name={value ? 'star' : 'star-outline'} size={20} color={ink} />
      <View style={styles.text}>
        <Txt variant="headline" color={ink}>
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
    gap: spacing.md,
    minHeight: 48,
    borderRadius: radius.lg,
    overflow: 'hidden',
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
  },
  // Only the strip around the switch, clear of the words.
  confetti: { position: 'absolute', top: 0, bottom: 0, right: 0, width: STRIP },
  text: { flex: 1, minWidth: 0, gap: 1, marginRight: spacing.sm },
  track: { ...TRACK, borderRadius: radius.full, borderWidth: 1.5, padding: 2.5, justifyContent: 'center' },
  thumb: { width: 16, height: 16, borderRadius: radius.full },
  thumbOn: { alignSelf: 'flex-end' },
});
