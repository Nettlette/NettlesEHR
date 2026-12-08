import { PlaceholderScreen } from '@/components/placeholder-screen';
import { SectionIcons } from '@/components/section-icons';
import { useTheme } from '@/hooks/use-theme';

export default function EquipmentScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Equipment" icon={<SectionIcons.equipment color={theme.textSecondary} size={56} />} />;
}
