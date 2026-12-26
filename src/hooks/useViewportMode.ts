import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

export type ViewportMode = 'mobile' | 'tablet' | 'desktop';

export function detectNativeShell(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof window === 'undefined') return false;
  return (
    Boolean((window as unknown as { WorkLifeNativeBridge?: unknown }).WorkLifeNativeBridge) ||
    window.location?.hostname === 'worklife.local'
  );
}

export function isSimulatorQueryEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('simulator') === '1';
  } catch {
    return false;
  }
}

export interface ViewportState {
  width: number;
  isNativeShell: boolean;
  mode: ViewportMode;
  isMobileLayout: boolean;
  isDesktopWeb: boolean;
  isWebShell: boolean;
}

export function useViewportMode(): ViewportState {
  const [state, setState] = useState<{ width: number; isNativeShell: boolean }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    isNativeShell: detectNativeShell(),
  }));

  useEffect(() => {
    const onResize = () => {
      setState({
        width: window.innerWidth,
        isNativeShell: detectNativeShell(),
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const mode: ViewportMode =
    state.isNativeShell || state.width < 768
      ? 'mobile'
      : state.width < 1024
        ? 'tablet'
        : 'desktop';

  return {
    width: state.width,
    isNativeShell: state.isNativeShell,
    mode,
    isMobileLayout: mode === 'mobile',
    isDesktopWeb: mode === 'desktop',
    isWebShell: !state.isNativeShell && state.width >= 768,
  };
}
