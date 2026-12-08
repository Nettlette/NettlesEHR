// One icon per app section, used in the tab bar and on each section's page.
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

type IconProps = { color: string; size: number };

// Font Awesome glyphs are visually larger than the others, so scale them down to match.
const fa = (size: number) => Math.round(size * 0.85);

export const SectionIcons = {
  /** Star of Life */
  reports: ({ color, size }: IconProps) => <FontAwesome6 name="star-of-life" solid color={color} size={fa(size)} />,
  /** Dollar sign */
  billing: ({ color, size }: IconProps) => <FontAwesome6 name="dollar-sign" solid color={color} size={fa(size)} />,
  /** Briefcase with a person (outline) */
  management: ({ color, size }: IconProps) => (
    <MaterialCommunityIcons name="briefcase-account-outline" color={color} size={size} />
  ),
  /** Cardiac monitor (outline) */
  equipment: ({ color, size }: IconProps) => <MaterialIcons name="monitor-heart" color={color} size={size} />,
  /** Diploma / certificate (outline) */
  certifications: ({ color, size }: IconProps) => (
    <MaterialCommunityIcons name="certificate-outline" color={color} size={size} />
  ),
  /** Flow chart */
  protocols: ({ color, size }: IconProps) => <MaterialCommunityIcons name="sitemap-outline" color={color} size={size} />,
};

export type Section = keyof typeof SectionIcons;
