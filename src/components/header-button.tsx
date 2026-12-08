import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ACCENT } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Accent, Palette, Spacing } from '@/constants/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/**
 * Filled button for screen headers, e.g. "+ New Patient" and "‹ Home" (variant "back").
 * Pass `icon` instead of `title` for an icon-only button, e.g. the pencil for Edit; `label` is then required.
 */
export function HeaderButton(
  props: { onPress: () => void; variant?: 'primary' | 'back' } & (
    | { title: string; label?: string; icon?: undefined }
    | { icon: IconName; label: string; title?: undefined }
  )
) {
  const { title, onPress, label, icon, variant = 'primary' } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.button, variant === 'back' && styles.back, pressed && styles.pressed]}>
      {icon ? (
        <MaterialCommunityIcons name={icon} size={20} color={Accent.text} />
      ) : (
        <ThemedText type="smallBold" style={styles.text}>
          {title}
        </ThemedText>
      )}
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
