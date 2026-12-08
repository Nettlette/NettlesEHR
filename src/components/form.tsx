import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Colors, Danger, Palette, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const ACCENT = Accent.background;
const DANGER = Danger.background;

/** Scrollable, keyboard-aware page with a centered column. */
export function FormScreen({ children }: { children: ReactNode }) {
  return (
    <ThemedView style={styles.flex}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

export function TextField({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={Colors.light.textSecondary}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

export function Button({
  title,
  onPress,
  loading = false,
  variant = 'primary',
  size = 'large',
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'blue';
  /** large: full width (forms). small: compact, sized to its text. */
  size?: 'large' | 'small';
}) {
  const theme = useTheme();
  const background = {
    primary: ACCENT,
    danger: DANGER,
    blue: Palette.blue,
    secondary: theme.backgroundElement,
  }[variant];
  const color = variant === 'secondary' ? theme.text : variant === 'danger' ? Danger.text : Accent.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.button, size === 'small' && styles.buttonSmall, { backgroundColor: background, opacity: pressed || loading ? 0.7 : 1 }]}>
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <ThemedText type={size === 'small' ? 'small' : undefined} style={[styles.buttonText, { color }]}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}

/** A row of selectable chips (single choice). */
export function ChoiceChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(o.value)}
              style={[styles.chip, { backgroundColor: selected ? ACCENT : theme.backgroundElement }]}>
              <ThemedText type="small" style={{ color: selected ? Accent.text : theme.text }}>
                {o.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <ThemedText accessibilityRole="alert" style={styles.error}>
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: Spacing.four },
  column: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: Spacing.three },
  field: { gap: Spacing.one },
  // White with a blue border in both themes, so the text is always black.
  input: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Palette.blue,
    backgroundColor: Palette.white,
    color: Palette.black,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: { borderRadius: 10, paddingVertical: 14, alignItems: 'center', minHeight: 50, justifyContent: 'center' },
  buttonSmall: { alignSelf: 'flex-start', minHeight: 36, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: 8 },
  buttonText: { fontWeight: 600 },
  error: { color: DANGER },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, minWidth: 48, alignItems: 'center' },
});

