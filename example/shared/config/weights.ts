import HeartIcon from '@syntum/phosphor/icons/Heart';
import HouseIcon from '@syntum/phosphor/icons/House';
import LightningIcon from '@syntum/phosphor/icons/Lightning';
import ShieldCheckIcon from '@syntum/phosphor/icons/ShieldCheck';
import type { IconWeight } from '@syntum/phosphor/lib';

export const weightSamples = [
  ['House', HouseIcon],
  ['Heart', HeartIcon],
  ['Lightning', LightningIcon],
  ['Shield check', ShieldCheckIcon],
] as const;

export const iconWeights: readonly IconWeight[] = ['thin', 'light', 'regular', 'bold', 'fill', 'duotone'];
