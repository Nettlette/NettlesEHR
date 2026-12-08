import { PlaceholderScreen } from '@/components/placeholder-screen';
import { SectionIcons } from '@/components/section-icons';
import { useTheme } from '@/hooks/use-theme';

export default function ReportsScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Reports" icon={<SectionIcons.reports color={theme.textSecondary} size={56} />} />;
}
