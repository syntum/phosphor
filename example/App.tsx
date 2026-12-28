import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Header } from '@/features/header';
import { IconContextCard } from '@/features/icon-context';
import { MotionRefCard } from '@/features/motion-ref';
import { SubpathsCard } from '@/features/subpaths';
import { TransformsCard } from '@/features/transforms';
import { WeightGridCard } from '@/features/weight-grid';
import { breakpoint, color, layout, spacing } from '@/shared/config';

export const App = () => {
  const { width } = useWindowDimensions();
  const narrow = width < breakpoint.narrowLayout;

  return (
    <ScrollView style={styles.page} contentInsetAdjustmentBehavior='automatic'>
      <StatusBar style='dark' />
      <View style={[styles.content, narrow && styles.narrow]}>
        <Header narrow={narrow} width={width} />
        <WeightGridCard />
        <View style={[styles.group, !narrow && styles.row]}>
          <SubpathsCard />
          <IconContextCard />
        </View>
        <View style={[styles.group, !narrow && styles.row]}>
          <TransformsCard />
          <MotionRefCard />
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: {
    alignSelf: 'center',
    gap: spacing.lg,
    maxWidth: layout.maxContentWidth,
    padding: spacing.xxl,
    width: '100%',
  },
  group: {
    gap: spacing.lg,
  },
  narrow: {
    gap: spacing.md,
    paddingBottom: layout.narrowPaddingBottom,
    paddingHorizontal: spacing.md,
    paddingTop: layout.narrowPaddingTop,
  },
  page: {
    backgroundColor: color.pageBg,
    flex: 1,
  },
  row: {
    flexDirection: 'row',
  },
});
