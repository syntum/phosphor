import { useEffect, useRef, useState } from 'react';
import type { Svg } from 'react-native-svg';

import { isSvgNodeAttached } from '@/shared/lib';

export const useSvgRefStatus = () => {
  const svgRef = useRef<Svg | null>(null);
  const [attached, setAttached] = useState(false);

  useEffect(() => {
    setAttached(isSvgNodeAttached(svgRef.current));
  }, []);

  return {
    attached,
    svgRef,
  };
};
