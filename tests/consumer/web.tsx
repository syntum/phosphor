import { HouseIcon, IconContext } from '@syntum/phosphor';
import type { Icon, IconProps, PhosphorIconProps } from '@syntum/phosphor';
import { House as Bold } from '@syntum/phosphor/bold';
import Home from '@syntum/phosphor/icons/House';
import { createSingleWeightIcon, IconBase } from '@syntum/phosphor/lib';
import Regular from '@syntum/phosphor/regular/House';
import { House } from '@syntum/phosphor/ssr';
import { createRef } from 'react';

const ref = createRef<SVGSVGElement>();
const defaults: PhosphorIconProps = { weight: 'duotone', size: '1em' };
const props: IconProps = {
  ...defaults,
  style: { transform: 'rotate(90deg)' },
  onClick: (event) => event.currentTarget.getBBox(),
};
const Custom: Icon = createSingleWeightIcon('M1,1', 'fill', 'Dot');

<IconContext.Provider value={props}>
  <HouseIcon {...props} ref={ref} size={undefined} weight={undefined} duotoneOpacity={undefined} />
  <Home
    ref={ref}
    disabled
    onPress={(event) => event.currentTarget.focus()}
    testID='home'
    accessibilityLabelledBy='caption'
    transform={[{ rotate: '45deg' }]}
  />
  <Regular ref={ref} />
  <House ref={ref} title='Home' />
  <Bold ref={ref} />
  <Custom ref={ref} />
  <IconBase ref={ref} weights={new Map()} />
</IconContext.Provider>;

// @ts-expect-error Invalid SVG ref.
<HouseIcon ref={createRef<HTMLButtonElement>()} />;
// @ts-expect-error Provider values do not forward refs.
<IconContext.Provider value={{ ref }}>
  <HouseIcon />
</IconContext.Provider>;
// @ts-expect-error Invalid weight.
<Home weight='heavy' />;
// @ts-expect-error Icon paths already supply SVG children.
<Home dangerouslySetInnerHTML={{ __html: '<circle />' }} />;
