import React from 'react';
import { View, StyleSheet, Pressable, ScrollView, Text } from 'react-native';
import { light, radius, spacing } from '@/theme/tokens';
import { type as typeScale } from '@/theme/type';
import i18n from '@/lib/i18n';

type Props = { children: React.ReactNode };
type State = { error: Error | null };

// A render error anywhere below this used to take the whole app down to a blank
// white screen with no way out. This catches it and offers a way back — the
// birthdays are on the phone, untouched, so remounting is almost always enough.
//
// Sits outside every provider (including ThemeProvider), so it styles itself
// with the static light palette rather than the theme hook.
const c = light;

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Unhandled render error', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <View style={styles.wrap}>
        <Text style={[typeScale.title, styles.title]}>{i18n.t('something_went_wrong')}</Text>
        <Text style={[typeScale.body, styles.blurb]}>{i18n.t('error_boundary_body')}</Text>

        <Pressable
          onPress={() => this.setState({ error: null })}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
        >
          <Text style={[typeScale.bodyStrong, { color: c.onInverse }]}>{i18n.t('try_again')}</Text>
        </Pressable>

        {/* Only useful while developing, and hidden behind a scroll so it never
            dominates the screen. */}
        {__DEV__ && (
          <ScrollView style={styles.details} contentContainerStyle={{ padding: 12 }}>
            <Text style={[typeScale.footnote, styles.mono]}>
              {error.message}
              {'\n\n'}
              {error.stack}
            </Text>
          </ScrollView>
        )}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: c.bg,
    padding: spacing.xxl,
  },
  title: { color: c.text },
  blurb: { marginTop: spacing.sm, maxWidth: 340, color: c.muted },
  button: {
    alignSelf: 'flex-start',
    marginTop: spacing.xl,
    backgroundColor: c.inverse,
    paddingHorizontal: spacing.xl,
    minHeight: 50,
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  details: {
    maxHeight: 200,
    alignSelf: 'stretch',
    marginTop: spacing.xl,
    borderRadius: radius.md,
    backgroundColor: c.surfaceAlt,
  },
  mono: { color: c.muted },
});
