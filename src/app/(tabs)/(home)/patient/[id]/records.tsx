import Ionicons from '@expo/vector-icons/Ionicons';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/hooks/use-theme';

export default function RecordsScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Records" icon={<Ionicons name="document-text-outline" color={theme.textSecondary} size={56} />} />;
}
