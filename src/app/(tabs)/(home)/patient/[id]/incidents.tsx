import Ionicons from '@expo/vector-icons/Ionicons';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/hooks/use-theme';

export default function IncidentsScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Incidents" icon={<Ionicons name="warning-outline" color={theme.textSecondary} size={56} />} />;
}
