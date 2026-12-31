import PaperPlaneRightIcon from '@syntum/phosphor/icons/PaperPlaneRight';
import { StyleSheet, View } from 'react-native';

import { color, iconSize, layout, spacing } from '@/shared/config';
import { Card, Sample } from '@/shared/ui';

export const TransformsCard = () => (
  <Card title='Mirroring & transforms'>
    <View style={styles.examples}>
      <Sample label='Original'>
        <PaperPlaneRightIcon size={iconSize.md} color={color.ink} />
      </Sample>
      <Sample label='Mirrored'>
        <PaperPlaneRightIcon size={iconSize.md} color={color.ink} mirrored />
      </Sample>
      <Sample label='Mirrored -25°'>
        <PaperPlaneRightIcon
          size={iconSize.md}
          color={color.ink}
          mirrored
          style={{ transform: [{ rotate: '-25deg' }] }}
        />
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
