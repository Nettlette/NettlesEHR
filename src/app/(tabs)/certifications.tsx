import { PlaceholderScreen } from '@/components/placeholder-screen';
import { SectionIcons } from '@/components/section-icons';
import { useTheme } from '@/hooks/use-theme';

export default function CertificationsScreen() {
  const theme = useTheme();
  return <PlaceholderScreen title="Certifications" icon={<SectionIcons.certifications color={theme.textSecondary} size={56} />} />;
}
