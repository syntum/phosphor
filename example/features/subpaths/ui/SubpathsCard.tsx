import SparkleIcon from '@syntum/phosphor/duotone/Sparkle';
import StarIcon from '@syntum/phosphor/fill/Star';
import { ActivityIcon } from '@syntum/phosphor/icons/Pulse';
import RocketLaunchIcon from '@syntum/phosphor/icons/RocketLaunch';
import MapPinIcon from '@syntum/phosphor/regular/MapPin';
import { StyleSheet, View } from 'react-native';

import { color, iconSize, layout, opacity, spacing } from '@/shared/config';
import { Card, Sample } from '@/shared/ui';

export const SubpathsCard = () => (
  <Card title='Subpaths & aliases'>
    <View style={styles.examples}>
      <Sample label='Default'>
        <RocketLaunchIcon size={iconSize.md} color={color.indigo} />
      </Sample>
      <Sample label='Regular'>
        <MapPinIcon size={iconSize.md} color={color.ink} />
      </Sample>
      <Sample label='Duotone'>
        <SparkleIcon
          size={iconSize.md}
          color={color.amberDark}
          duotoneColor={color.amberLight}
          duotoneOpacity={opacity.sparkleDuotone}
        />
      </Sample>
      <Sample label='Fill'>
        <StarIcon size={iconSize.md} color={color.amber} />
      </Sample>
      <Sample label='Alias'>
        <ActivityIcon size={iconSize.md} color={color.rose} />
      </Sample>
    </View>
  </Card>
);

const styles = StyleSheet.create({
  examples: {
    flexDirection: 'row',
    marginHorizontal: -spacing.sm,
    marginTop: layout.examplesMarginTop,
  },
});
