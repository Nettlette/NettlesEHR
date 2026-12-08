import { Pressable, StyleSheet } from 'react-native';

import { ACCENT } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

/** Filled button for screen headers, e.g. "+ New Patient" and "Edit". */
export function HeaderButton({ title, onPress, label }: { title: string; onPress: () => void; label?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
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
  pressed: { opacity: 0.7 },
  text: { color: '#ffffff' },
});
