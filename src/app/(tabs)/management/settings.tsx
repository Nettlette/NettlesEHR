import Ionicons from '@expo/vector-icons/Ionicons';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/hooks/use-theme';

export default function SettingsScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Settings" icon={<Ionicons name="settings-outline" color={theme.textSecondary} size={56} />} />;
}
