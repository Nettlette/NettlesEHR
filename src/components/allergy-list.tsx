import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Allergy, Spacing } from '@/constants/theme';

/** Allergies as red badges, or "No known allergies". */
export function AllergyList({ allergies }: { allergies: string[] }) {
  if (allergies.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        No known allergies
      </ThemedText>
    );
  }
  return (
    <View style={styles.row} accessibilityLabel={`Allergies: ${allergies.join(', ')}`}>
      {allergies.map((a) => (
        <View key={a} style={styles.badge}>
          <ThemedText type="small" style={styles.text}>
            {a}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  badge: {
    backgroundColor: Allergy.background,
    borderColor: Allergy.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
  },
  text: { color: Allergy.text, fontWeight: 600 },
});
