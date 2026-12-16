import { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeContext';
import { Txt } from '@/components/Txt';
import { Icon } from '@/components/Icon';

type Held = { title: string; detail?: string };

// --- tiny module-level emitter -------------------------------------------
// Forms call showHeld() just before they close; the single mounted notice
// picks it up. No context needed — this is fire-and-forget UI.
let listener: ((held: Held) => void) | null = null;

/**
 * Tell the user the app has taken the job on. The reassurance is the product:
 * every successful save answers with one of these, saying when the reminder
 * will come.
 */
export function showHeld(title: string, detail?: string) {
  listener?.({ title, detail });
}

// A small notice that drops in from the top, holds a moment, and leaves.
export function HeldNotice() {
  const insets = useSafeAreaInsets();
  const { c, floatShadow } = useTheme();
  const [held, setHeld] = useState<Held | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    listener = (next) => {
      setHeld(next);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setHeld(null), 3400);
    };
    return () => {
      listener = null;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!held) return null;

  return (
    <Animated.View
      entering={FadeInUp.duration(240)}
      exiting={FadeOutUp.duration(180)}
      pointerEvents="none"
      style={[styles.wrap, { paddingTop: insets.top + spacing.sm }]}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.bar, { backgroundColor: c.inverse }, floatShadow]}>
        <Icon name="checkmark-circle" size={22} color={c.onInverse} />
        <View style={styles.text}>
          <Txt variant="calloutStrong" color={c.onInverse} numberOfLines={1}>
            {held.title}
          </Txt>
          {held.detail ? (
            <Txt variant="footnote" color={c.onInverseMuted}>
              {held.detail}
            </Txt>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.page,
    zIndex: 30,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    width: '100%',
    maxWidth: 520,
  },
  text: { flex: 1, minWidth: 0 },
});
