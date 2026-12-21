import { createElement, createRef } from 'react';
import icons = require('@syntum/phosphor');
import home = require('@syntum/phosphor/icons/House');
import regular = require('@syntum/phosphor/regular/House');
import server = require('@syntum/phosphor/ssr');

createElement(home.default, { weight: 'bold' });
createElement(home.HouseIcon, { color: 'red' });
createElement(icons.House, { size: 32 });
createElement(regular.default);

const ref = createRef<SVGSVGElement>();
createElement(server.House, {
  ref,
  onClick: (event) => event.currentTarget.focus(),
  style: { transform: 'rotate(30deg)' },
});

// @ts-expect-error Subpath imports must restrict weights to the six supported values.
createElement(home.default, { weight: 'heavy' });
// @ts-expect-error Root imports must reject boolean sizes.
createElement(icons.House, { size: true });
