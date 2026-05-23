import { useEffect, useState } from 'react';
import { Dimensions } from 'react-native';

export function useDeviceType() {
  const [dimensions, setDimensions] = useState(() => Dimensions.get('window'));

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });
    return () => sub.remove();
  }, []);

  const { width } = dimensions;
  const isIPad = width >= 768;
  const maxWidth = isIPad ? 600 : width;
  const horizontalPadding = isIPad ? 48 : 24;

  return { isIPad, maxWidth, horizontalPadding, width };
}
