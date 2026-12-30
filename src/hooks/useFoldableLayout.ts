import { useEffect, useState } from 'react';
import type { DevicePosture } from '../types/cashflow';

export interface FoldableMetrics {
  detectedPosture: Exclude<DevicePosture, 'auto'>;
  effectivePosture: Exclude<DevicePosture, 'auto'>;
  isDualScreen: boolean;
  isTabletop: boolean;
  hingeWidth: number;
  viewportWidth: number;
}

export function useFoldableLayout(overridePosture: DevicePosture): FoldableMetrics {
  const [metrics, setMetrics] = useState<Omit<FoldableMetrics, 'effectivePosture'>>(() =>
    measureViewport()
  );

  useEffect(() => {
    const update = () => setMetrics(measureViewport());
    window.addEventListener('resize', update);

    const hSeg = window.matchMedia('(horizontal-viewport-segments: 2)');
    const vSeg = window.matchMedia('(vertical-viewport-segments: 2)');
    hSeg.addEventListener?.('change', update);
    vSeg.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      hSeg.removeEventListener?.('change', update);
      vSeg.removeEventListener?.('change', update);
    };
  }, []);

  const effectivePosture: Exclude<DevicePosture, 'auto'> =
    overridePosture === 'auto' ? metrics.detectedPosture : overridePosture;

  return {
    ...metrics,
    effectivePosture,
    isDualScreen: effectivePosture === 'duo' || effectivePosture === 'fold',
  };
}

function measureViewport(): Omit<FoldableMetrics, 'effectivePosture'> {
  if (typeof window === 'undefined') {
    return {
      detectedPosture: 'phone',
      isDualScreen: false,
      isTabletop: false,
      hingeWidth: 0,
      viewportWidth: 390,
    };
  }

  const width = window.innerWidth;
  const hasHorizontalSegments = window.matchMedia('(horizontal-viewport-segments: 2)').matches;
  const hasVerticalSegments = window.matchMedia('(vertical-viewport-segments: 2)').matches;

  // Check emerging Window Segments API if supported by Chromium on Surface Duo / Galaxy Z Fold
  const viewportSegments = (window as unknown as { viewport?: { segments?: DOMRect[] } }).viewport?.segments;
  let hingeWidth = 0;
  if (viewportSegments && viewportSegments.length >= 2) {
    hingeWidth = Math.max(0, Math.round(viewportSegments[1].left - viewportSegments[0].right));
  }

  if (hasHorizontalSegments) {
    return {
      detectedPosture: hingeWidth > 16 ? 'duo' : 'fold',
      isDualScreen: true,
      isTabletop: false,
      hingeWidth: hingeWidth || 28,
      viewportWidth: width,
    };
  }

  if (hasVerticalSegments) {
    return {
      detectedPosture: 'fold',
      isDualScreen: true,
      isTabletop: true,
      hingeWidth: 20,
      viewportWidth: width,
    };
  }

  if (width >= 1080) {
    return {
      detectedPosture: 'desktop',
      isDualScreen: false,
      isTabletop: false,
      hingeWidth: 0,
      viewportWidth: width,
    };
  }

  if (width >= 620) {
    return {
      detectedPosture: 'fold',
      isDualScreen: true,
      isTabletop: false,
      hingeWidth: 16,
      viewportWidth: width,
    };
  }

  return {
    detectedPosture: 'phone',
    isDualScreen: false,
    isTabletop: false,
    hingeWidth: 0,
    viewportWidth: width,
  };
}
