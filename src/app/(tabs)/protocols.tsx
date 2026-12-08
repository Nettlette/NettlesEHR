import { PlaceholderScreen } from '@/components/placeholder-screen';
import { SectionIcons } from '@/components/section-icons';
import { useTheme } from '@/hooks/use-theme';

export default function ProtocolsScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Protocols" icon={<SectionIcons.protocols color={theme.textSecondary} size={56} />} />;
}
