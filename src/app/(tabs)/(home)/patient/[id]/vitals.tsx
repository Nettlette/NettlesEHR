import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/hooks/use-theme';

export default function VitalsScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Vitals" icon={<MaterialCommunityIcons name="heart-pulse" color={theme.textSecondary} size={56} />} />;
}
