import { HouseIcon } from '@syntum/phosphor';
import type { IconColor } from '@syntum/phosphor';
import Home from '@syntum/phosphor/icons/House';
import Regular from '@syntum/phosphor/regular/House';
import { House as ServerHouse } from '@syntum/phosphor/ssr';
import { createElement, createRef } from 'react';

const color: IconColor = 'red';
createElement(Home, { weight: 'bold' });
createElement(HouseIcon, { color });
createElement(Regular, { className: 'home' });

const ref = createRef<SVGSVGElement>();
createElement(ServerHouse, {
  ref,
  onClick: (event) => event.currentTarget.focus(),
  style: { transform: 'rotate(30deg)' },
});

// @ts-expect-error Subpath imports must restrict weights to the six supported values.
createElement(Home, { weight: 'heavy' });
// @ts-expect-error Root imports must reject boolean sizes.
createElement(HouseIcon, { size: true });
