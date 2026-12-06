export type QualityTier = 'high' | 'balanced' | 'low';

export interface WebGLProbeResult {
  available: boolean;
  software: boolean;
}

export interface DeviceProfile {
  tier: QualityTier;
  webglAvailable: boolean;
  softwareWebGL: boolean;
  saveData: boolean;
  coarsePointer: boolean;
  reducedMotion: boolean;
}

interface NavigatorHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|software|basic render driver|lavapipe/i;

function disposeTestContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): void {
  if (!gl) return;
  try {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Ignore cleanup errors on restricted contexts.
  }
}

export function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '');
      if (SOFTWARE_RENDERER_RE.test(renderer)) return true;
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
    return SOFTWARE_RENDERER_RE.test(baseRenderer);
  } catch {
    return false;
  }
}

/** Fast WebGL API presence check that avoids creating a throwaway WebGL context. */
export function supportsWebGLContext(): boolean {
  return typeof window !== 'undefined' && (Boolean(window.WebGL2RenderingContext) || Boolean(window.WebGLRenderingContext));
}

let cachedProbe: WebGLProbeResult | null = null;

/** Probes WebGL availability and detects software-rasterized contexts once. */
export function probeWebGL(): WebGLProbeResult {
  if (cachedProbe) return cachedProbe;
  if (typeof window === 'undefined' || !window.WebGLRenderingContext) {
    cachedProbe = { available: false, software: false };
    return cachedProbe;
  }

  try {
    const canvas = document.createElement('canvas');
    const hwGl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) ??
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true });

    if (hwGl) {
      const software = isSoftwareRenderer(hwGl);
      disposeTestContext(hwGl);
      cachedProbe = { available: true, software };
      return cachedProbe;
    }

    const fallbackCanvas = document.createElement('canvas');
    const swGl =
      fallbackCanvas.getContext('webgl2') ??
      fallbackCanvas.getContext('webgl') ??
      (fallbackCanvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (swGl) {
      disposeTestContext(swGl);
      cachedProbe = { available: true, software: true };
      return cachedProbe;
    }
  } catch {
    // WebGL blocked or unavailable.
  }

  cachedProbe = { available: false, software: false };
  return cachedProbe;
}

export interface DetectDeviceProfileOptions {
  /** Skip creating temporary WebGL probe contexts when the canvas will not mount (e.g. mobile). */
  probeWebGL?: boolean;
}

/** Classifies hardware, network, and motion preferences into a quality tier. */
export function detectDeviceProfile(options: DetectDeviceProfileOptions = {}): DeviceProfile {
  const shouldProbeWebGL = options.probeWebGL ?? true;
  if (typeof window === 'undefined') {
    return {
      tier: 'high',
      webglAvailable: false,
      softwareWebGL: false,
      saveData: false,
      coarsePointer: false,
      reducedMotion: false,
    };
  }

  const nav = navigator as NavigatorHints;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const saveData = Boolean(nav.connection?.saveData);
  const effectiveType = nav.connection?.effectiveType;
  const slowNetwork = effectiveType === 'slow-2g' || effectiveType === '2g';
  const memory = nav.deviceMemory;
  const cores = nav.hardwareConcurrency;
  const webgl = shouldProbeWebGL ? probeWebGL() : { available: false, software: false };

  let tier: QualityTier = 'high';
  if (
    reducedMotion ||
    saveData ||
    slowNetwork ||
    webgl.software ||
    (memory !== undefined && memory <= 2) ||
    (cores !== undefined && cores <= 2)
  ) {
    tier = 'low';
  } else if (
    (memory !== undefined && memory <= 4) ||
    (cores !== undefined && cores <= 4) ||
    coarsePointer
  ) {
    tier = 'balanced';
  }

  return {
    tier,
    webglAvailable: webgl.available,
    softwareWebGL: webgl.software,
    saveData,
    coarsePointer,
    reducedMotion,
  };
}

export function applyQualityAttribute(tier: QualityTier): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.quality = tier;
  }
}
