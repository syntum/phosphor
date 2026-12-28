import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { color, layout, spacing, typography } from '../config';

type Props = {
  label: string;
};

export const Sample = ({ children, label }: PropsWithChildren<Props>) => (
  <View style={styles.sample}>
    <View style={styles.glyph}>{children}</View>
    <Text style={styles.caption}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  sample: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.xs,
  },
  glyph: {
    height: layout.glyphHeight,
    justifyContent: 'center',
  },
  caption: {
    ...typography.caption,
    color: color.muted,
    textAlign: 'center',
  },
});
