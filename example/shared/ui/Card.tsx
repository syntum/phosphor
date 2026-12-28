import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { color, layout, radius, spacing, typography } from '../config';

type Props = {
  headerRight?: ReactNode;
  title: string;
};

export const Card = ({ children, headerRight, title }: PropsWithChildren<Props>) => {
  const text = <Text style={styles.title}>{title}</Text>;

  return (
    <View style={styles.card}>
      {headerRight !== undefined ? (
        <View style={styles.toolbar}>
          {text}
          {headerRight}
        </View>
      ) : (
        text
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surface,
    borderColor: color.border,
    borderRadius: radius.card,
    borderWidth: 1,
    flexShrink: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: layout.cardPaddingVertical,
    width: '100%',
  },
  toolbar: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.cardTitle,
    color: color.ink,
  },
});
