import { Platform } from 'react-native';
import { Svg } from 'react-native-svg';

export const isSvgNodeAttached = (element: Svg | null): boolean => {
  if (Platform.OS !== 'web') {
    return element instanceof Svg;
  }

  return (
    element != null &&
    'nodeName' in element &&
    typeof element.nodeName === 'string' &&
    element.nodeName.toLowerCase() === 'svg'
  );
};
