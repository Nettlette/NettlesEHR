import { Pressable, StyleSheet } from 'react-native';

import { ACCENT } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Accent, Palette, Spacing } from '@/constants/theme';

/** Filled button for screen headers, e.g. "+ New Patient", "Edit", and "‹ Home" (variant "back"). */
export function HeaderButton({
  title,
  onPress,
  label,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  label?: string;
  variant?: 'primary' | 'back';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.button, variant === 'back' && styles.back, pressed && styles.pressed]}>
      <ThemedText type="smallBold" style={styles.text}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: ACCENT,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    marginLeft: Spacing.three,
    marginRight: Spacing.three,
  },
  back: { backgroundColor: Palette.blue },
  pressed: { opacity: 0.7 },
  text: { color: Accent.text },
});
