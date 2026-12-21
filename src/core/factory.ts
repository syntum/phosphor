import type { PropsWithoutRef } from 'react';

import { forwardRef } from './instance.js';
import type {
  IconComponent,
  IconFactory,
  IconRenderer,
  IconWeightsProp,
  SingleWeightIconFactory,
  WeightResolver,
} from './types.js';
import { resolveWeightNode } from './weights.js';

function defineIconComponent<TRef, TProps, TResolved>(
  displayName: string,
  useProps: (props: PropsWithoutRef<TProps>) => TResolved,
  render: IconRenderer<TRef, TResolved>,
  resolve: WeightResolver,
): IconComponent<TRef, TProps> {
  const Component = forwardRef<TRef, TProps>((props, ref) => render(ref, resolve, useProps(props)));
  Component.displayName = `${displayName}Icon`;

  return Component;
}

export function createIconBase<TRef, TBaseProps extends IconWeightsProp, TResolved>(
  useProps: (props: Omit<PropsWithoutRef<TBaseProps>, 'weights'>) => TResolved,
  render: IconRenderer<TRef, TResolved>,
): IconComponent<TRef, TBaseProps> {
  const Component = forwardRef<TRef, TBaseProps>(({ weights, ...props }, ref) =>
    render(ref, resolveWeightNode(weights), useProps(props)),
  );
  Component.displayName = 'IconBase';

  return Component;
}

export function createIconFactory<TRef, TProps, TResolved>(
  useProps: (props: PropsWithoutRef<TProps>) => TResolved,
  render: IconRenderer<TRef, TResolved>,
): IconFactory<TRef, TProps> {
  return (iconName, weights) => defineIconComponent(iconName, useProps, render, resolveWeightNode(weights));
}

export function createFixedIconFactory<TRef, TProps, TResolved>(
  useProps: (props: PropsWithoutRef<TProps>) => TResolved,
  render: IconRenderer<TRef, TResolved>,
): SingleWeightIconFactory<TRef, TProps> {
  return (def, fixedWeight, iconName) => {
    const weightLabel = fixedWeight ? fixedWeight[0].toUpperCase() + fixedWeight.slice(1) : '';

    return defineIconComponent(`${iconName}${weightLabel}`, useProps, render, (_, renderDef) => renderDef(def));
  };
}
