import { PlaceholderScreen } from '@/components/placeholder-screen';
import { SectionIcons } from '@/components/section-icons';
import { useTheme } from '@/hooks/use-theme';

export default function BillingScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Billing" icon={<SectionIcons.billing color={theme.textSecondary} size={56} />} />;
}
