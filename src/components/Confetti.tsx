import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeContext';
import { confettiPieces, inkColor, pieceBox, scatterConfetti, type ConfettiPiece, type Rect } from '@/theme/confetti';

// A few pieces of paper confetti, behind a leaf on the day itself and on an
// important birthday's red page (`avoid`). They drift
// down onto the page once, when it appears, and then stay where they landed.
// With reduced motion on they are simply there.

function Piece({
  p,
  width,
  height,
  still,
  onAccent,
}: {
  p: ConfettiPiece;
  width: number;
  height: number;
  still: boolean;
  onAccent?: boolean;
}) {
  const { c } = useTheme();
  const fall = useSharedValue(still ? 1 : 0);

  useEffect(() => {
    if (still) return;
    fall.value = withDelay(
      Math.round(p.delay * 450),
      withTiming(1, { duration: 1100 + Math.round(p.delay * 500), easing: Easing.out(Easing.cubic) }),
    );
  }, [fall, p.delay, still]);

  const { w, h } = pieceBox(p);
  const restY = p.y * height - h / 2;
  const startY = -24 - p.delay * 40;

  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, fall.value * 3),
    transform: [
      { translateY: startY + (restY - startY) * fall.value },
      { rotate: `${p.rotate - 120 * (1 - fall.value)}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: p.x * width - w / 2,
          top: 0,
          width: w,
          height: h,
          borderRadius: p.shape === 'dot' ? w / 2 : p.shape === 'strip' ? 1 : 1.5,
          backgroundColor: inkColor(c, p.ink, onAccent),
        },
        style,
      ]}
    />
  );
}

export function Confetti({
  seed,
  count,
  avoid,
}: {
  seed: string;
  count?: number;
  /** For a red page: scatter all over it in white and black, clear of these places. */
  avoid?: Rect[];
}) {
  const still = useReducedMotion();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const pieces = useMemo(
    () => (!size ? [] : avoid ? scatterConfetti(seed, count ?? 22, size, avoid) : confettiPieces(seed, count)),
    [seed, count, size, avoid],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!size || size.width !== width || size.height !== height) setSize({ width, height });
  };

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {size
        ? pieces.map((p, i) => (
            <Piece key={i} p={p} width={size.width} height={size.height} still={still} onAccent={!!avoid} />
          ))
        : null}
    </View>
  );
}
