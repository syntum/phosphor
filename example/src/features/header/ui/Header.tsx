import PhosphorLogoIcon from '@syntum/phosphor/icons/PhosphorLogo';
import { name as packageName, version as packageVersion } from '@syntum/phosphor/package.json';
import { StyleSheet, Text, View } from 'react-native';

import { breakpoint, color, iconSize, radius, spacing, typography } from '@/shared/config';

type Props = {
  narrow: boolean;
  width: number;
};

export const Header = ({ narrow, width }: Props) => {
  const showVersionBadge = width >= breakpoint.versionBadge;

  return (
    <View style={styles.header}>
      <View style={styles.logo}>
        <PhosphorLogoIcon weight='fill' size={iconSize.md} color={color.ink} />
      </View>

      <Text style={styles.brand}>Phosphor</Text>
      <Text style={styles.platform}>React Native</Text>

      <View style={styles.spacer} />

      {!narrow && <Text style={styles.package}>{packageName}</Text>}
      {showVersionBadge && <Text style={styles.version}>v{packageVersion}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  brand: {
    ...typography.brand,
    color: color.ink,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  logo: {
    backgroundColor: color.accent,
    borderRadius: radius.logo,
    padding: spacing.xs,
  },
  package: {
    ...typography.mono,
    color: color.muted,
  },
  platform: {
    ...typography.subtitle,
    color: color.muted,
  },
  spacer: {
    flex: 1,
  },
  version: {
    ...typography.badge,
    backgroundColor: color.ink,
    borderRadius: radius.sm,
    color: color.white,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
});
