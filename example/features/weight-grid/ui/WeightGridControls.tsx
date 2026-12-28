import CheckIcon from '@syntum/phosphor/icons/Check';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { color, iconSize, layout, radius, spacing, typography } from '@/shared/config';
import { buildSelectionAttributes } from '@/shared/lib';

const colorSwatches = [
  { name: 'Ink', value: color.ink },
  { name: 'Teal', value: color.teal },
  { name: 'Indigo', value: color.indigo },
  { name: 'Rose', value: color.rose },
];

const pickerSizes = [24, 32, 40] as const;

type Props = {
  onSelectColor: (value: string) => void;
  onSelectSize: (value: number) => void;
  selectedColor: string;
  size: number;
};

export const WeightGridControls = ({ onSelectColor, onSelectSize, selectedColor, size }: Props) => (
  <View style={styles.controls}>
    {colorSwatches.map(({ name, value }) => (
      <Pressable
        key={name}
        accessibilityRole='button'
        accessibilityLabel={name}
        {...buildSelectionAttributes(value === selectedColor)}
        hitSlop={4}
        onPress={() => onSelectColor(value)}
        style={[styles.swatch, { backgroundColor: value }]}
      >
        {selectedColor === value && <CheckIcon color={color.white} weight='bold' size={iconSize.sm} />}
      </Pressable>
    ))}
    <View style={styles.sizes}>
      {pickerSizes.map((value) => (
        <Pressable
          key={value}
          accessibilityRole='button'
          accessibilityLabel={`${value} pixels`}
          {...buildSelectionAttributes(value === size)}
          onPress={() => onSelectSize(value)}
          style={[styles.size, size === value && styles.active]}
        >
          <Text style={styles.label}>{value}</Text>
        </Pressable>
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  active: {
    backgroundColor: color.accent,
  },
  controls: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
    color: color.ink,
  },
  size: {
    alignItems: 'center',
    borderRadius: radius.sm,
    height: layout.sizeButtonHeight,
    justifyContent: 'center',
    width: layout.sizeButtonWidth,
  },
  sizes: {
    backgroundColor: color.controlBg,
    borderRadius: radius.md,
    flexDirection: 'row',
    marginLeft: spacing.xs,
    padding: layout.controlInset,
  },
  swatch: {
    alignItems: 'center',
    borderRadius: radius.swatch,
    height: layout.swatchSize,
    justifyContent: 'center',
    width: layout.swatchSize,
  },
});
