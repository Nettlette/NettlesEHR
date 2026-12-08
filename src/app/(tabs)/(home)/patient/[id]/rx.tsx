import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/hooks/use-theme';

export default function RxScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Rx" icon={<MaterialCommunityIcons name="pill" color={theme.textSecondary} size={56} />} />;
}
