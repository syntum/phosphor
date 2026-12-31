import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { breakpoint, color, iconSize, iconWeights, layout, typography, weightSamples } from '@/shared/config';
import { Card } from '@/shared/ui';

import { WeightGridControls } from './WeightGridControls';

const { ink } = color;

export const WeightGridCard = () => {
  const [color, setColor] = useState<string>(ink);
  const [size, setSize] = useState<number>(iconSize.md);

  const { width } = useWindowDimensions();
  const compact = width < breakpoint.compactGrid;

  return (
    <Card
      title='Icon weights'
      headerRight={
        <WeightGridControls onSelectColor={setColor} onSelectSize={setSize} selectedColor={color} size={size} />
      }
    >
      <View style={!compact && styles.row}>
        {!compact && (
          <View style={styles.rowLabels}>
            <View style={styles.columnHead} />
            {weightSamples.map(([name]) => (
              <View key={name} style={styles.cell}>
                <Text style={styles.label}>{name}</Text>
              </View>
            ))}
          </View>
        )}
        {iconWeights.map((weight) => (
          <View key={weight} style={compact ? styles.row : styles.column}>
            <View style={compact ? styles.weightLabel : styles.columnHead}>
              <Text style={[styles.label, styles.capitalize]}>{weight}</Text>
            </View>
            {weightSamples.map(([name, IconComponent]) => (
              <View key={name} style={[styles.cell, compact && styles.column, styles.center]}>
                <IconComponent alt={`${name} ${weight}`} size={size} color={color} weight={weight} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  capitalize: {
    color: color.muted,
    textTransform: 'capitalize',
  },
  cell: {
    borderColor: color.border,
    borderTopWidth: 1,
    height: layout.gridCellHeight,
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  column: {
    flex: 1,
  },
  columnHead: {
    height: layout.gridHeadHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.label,
    color: color.ink,
  },
  row: {
    flexDirection: 'row',
  },
  rowLabels: {
    width: '15%',
  },
  weightLabel: {
    borderColor: color.border,
    borderTopWidth: 1,
    justifyContent: 'center',
    width: layout.gridWeightWidth,
  },
});
