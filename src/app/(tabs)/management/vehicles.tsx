import Ionicons from '@expo/vector-icons/Ionicons';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTheme } from '@/hooks/use-theme';

export default function VehiclesScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Vehicles" icon={<Ionicons name="car-outline" color={theme.textSecondary} size={56} />} />;
}
