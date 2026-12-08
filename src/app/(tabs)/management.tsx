import { PlaceholderScreen } from '@/components/placeholder-screen';
import { SectionIcons } from '@/components/section-icons';
import { useTheme } from '@/hooks/use-theme';

export default function ManagementScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Management" icon={<SectionIcons.management color={theme.textSecondary} size={56} />} />;
}
