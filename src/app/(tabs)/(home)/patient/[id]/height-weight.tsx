import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/hooks/use-theme';

export default function HeightWeightScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Height & Weight" icon={<MaterialCommunityIcons name="ruler" color={theme.textSecondary} size={56} />} />;
}
