import BellRingingIcon from '@syntum/phosphor/icons/BellRinging';
import CompassIcon from '@syntum/phosphor/icons/Compass';
import GearSixIcon from '@syntum/phosphor/icons/GearSix';
import HeartIcon from '@syntum/phosphor/icons/Heart';
import { IconContext } from '@syntum/phosphor/lib';
import { StyleSheet, View } from 'react-native';

import { color, iconSize, layout, opacity, spacing } from '@/shared/config';
import { Card, Sample } from '@/shared/ui';

const contextValue = {
  color: color.contextPrimary,
  duotoneColor: color.contextDuotone,
  duotoneOpacity: opacity.contextDuotone,
  size: iconSize.md,
  weight: 'duotone',
} as const;

export const IconContextCard = () => (
  <Card title='Icon context'>
    <View style={styles.examples}>
      <IconContext.Provider value={contextValue}>
        <Sample label='Compass'>
          <CompassIcon />
        </Sample>
        <Sample label='Bell'>
          <BellRingingIcon />
        </Sample>
        <Sample label='Gear'>
          <GearSixIcon />
        </Sample>
        <Sample label='Override'>
          <HeartIcon color={color.rose} weight='fill' />
        </Sample>
      </IconContext.Provider>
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
