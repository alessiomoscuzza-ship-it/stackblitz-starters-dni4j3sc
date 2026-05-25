import { useState, useEffect } from 'react';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';
export type Orientation = 'portrait' | 'landscape';

interface DeviceLayout {
  type: DeviceType;
  orientation: Orientation;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  width: number;
  height: number;
  isTouchDevice: boolean;
}

const BREAKPOINTS = {
  mobile: 768,
  tablet: 1024,
} as const;

export function useDeviceLayout(): DeviceLayout {
  const [layout, setLayout] = useState<DeviceLayout>(() => getDeviceLayout());

  useEffect(() => {
    const handleResize = () => {
      setLayout(getDeviceLayout());
    };

    const handleOrientationChange = () => {
      setTimeout(() => setLayout(getDeviceLayout()), 100);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  return layout;
}

function getDeviceLayout(): DeviceLayout {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  let type: DeviceType;
  if (width < BREAKPOINTS.mobile && isTouchDevice) {
    type = 'mobile';
  } else if (width < BREAKPOINTS.tablet) {
    type = 'tablet';
  } else {
    type = 'desktop';
  }

  const orientation: Orientation = height > width ? 'portrait' : 'landscape';

  return {
    type,
    orientation,
    isMobile: type === 'mobile' && isTouchDevice,
    isTablet: type === 'tablet',
    isDesktop: type === 'desktop',
    width,
    height,
    isTouchDevice,
  };
}
