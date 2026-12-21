import { ActivityIcon, House, HouseIcon, IconContext } from '@syntum/phosphor';
import type {
  CreateIcon,
  CreateSingleWeightIcon,
  CrossPlatformProps,
  Icon,
  IconBaseComponent,
  IconComponent,
  IconProps,
  IconWeight,
  IconWeights,
  IconWeightSource,
  IconWeightsProp,
  PhosphorIconProps,
} from '@syntum/phosphor';
import { House as Bold } from '@syntum/phosphor/bold';
import { House as Duotone } from '@syntum/phosphor/duotone';
import { House as Fill } from '@syntum/phosphor/fill';
import Activity from '@syntum/phosphor/icons/Activity';
import Home from '@syntum/phosphor/icons/House';
import { createIcon, createSingleWeightIcon, IconBase } from '@syntum/phosphor/lib';
import { House as Light } from '@syntum/phosphor/light';
import { House as Regular } from '@syntum/phosphor/regular';
import { Activity as RegularActivity } from '@syntum/phosphor/regular/Activity';
import Fixed from '@syntum/phosphor/regular/House';
import { House as Thin } from '@syntum/phosphor/thin';
import { createRef } from 'react';
import type { ReactNode } from 'react';
import { Animated } from 'react-native';
import type { Svg } from 'react-native-svg';
import { Path } from 'react-native-svg';

const icons: Icon[] = [
  House,
  HouseIcon,
  Home,
  Fixed,
  ActivityIcon,
  Activity,
  RegularActivity,
  Thin,
  Light,
  Bold,
  Fill,
  Duotone,
  Regular,
];
const sharedDefaults: PhosphorIconProps = { size: 24, title: undefined };
const props: IconProps = {
  ...sharedDefaults,
  weight: 'duotone',
  size: '1em',
  duotoneColor: '#123',
  duotoneOpacity: 0,
  mirrored: true,
};
const inheritedOverrides: IconProps = {
  size: undefined,
  weight: undefined,
  color: undefined,
  duotoneOpacity: undefined,
};
const ref = createRef<Svg>();
<IconContext.Provider value={props}>
  <HouseIcon
    {...inheritedOverrides}
    ref={ref}
    alt='Home'
    title='Home'
    testID='home'
    onPress={() => {}}
    accessibilityRole='image'
    style={{ transform: [{ rotate: '90deg' }] }}
  />
</IconContext.Provider>;
const weights: IconWeights = {
  regular: 'M0,0',
  bold: '',
  fill: '',
  light: '',
  thin: '',
  duotone: [['M1,1', 0.4], 'M2,2'],
};
icons.push(createIcon('Test', weights), createSingleWeightIcon(weights.bold, 'bold', 'Test'));
// The root entry exports these types too, so consumers can annotate what the factories return.
const publicTypes: [CreateIcon, CreateSingleWeightIcon, IconBaseComponent, IconComponent<Svg, IconProps>] = [
  createIcon,
  createSingleWeightIcon,
  IconBase,
  HouseIcon,
];
icons.push(publicTypes[3]);
// Wrappers such as memo flatten the props into these named parts, which the root entry exports as well.
const source: IconWeightSource = weights;
const flattened: CrossPlatformProps & IconWeightsProp = { className: 'home', weights: source };
<IconBase ref={ref} {...flattened} />;
<IconBase ref={ref} weights={new Map<IconWeight, ReactNode>([['thin', <Path d='M0,0' />]])} />;
const AnimatedHouse = Animated.createAnimatedComponent(HouseIcon);
const color = new Animated.Value(0).interpolate({
  inputRange: [0, 1],
  outputRange: ['#166534', '#3730a3'],
});
<AnimatedHouse color={color} />;
// @ts-expect-error Unknown weights are not accepted.
<HouseIcon weight='heavy' />;
// @ts-expect-error Fixed components also accept only documented weight names.
<Fixed weight='medium' />;
// @ts-expect-error All six weights are required for a record.
createIcon('Test', { regular: 'M0,0' });
