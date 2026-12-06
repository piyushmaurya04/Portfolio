import type Lenis from 'lenis';
import type { QualityTier } from '../lib/deviceTier';

export type StartupPhase = 'shell-ready' | 'intro-running' | 'intro-complete' | 'interactive';

type Listener = () => void;

const scrollListeners = new Set<Listener>();
const stateListeners = new Set<Listener>();

/**
 * Mutable, non-reactive store shared between the DOM scroll layer and the
 * WebGL render loop. Updated every scroll tick; read inside useFrame or by
 * lightweight imperative subscribers so animations avoid React re-renders.
 */
export const scrollStore = {
  progress: 0,
  // Progress used to drive the 3D scene; excludes pinned-section scroll distance
  // so the model stays in sync with the text.
  modelProgress: 0,
  velocity: 0,
  active: 0,
  reducedMotion: false,
  simplified: false,
  tier: 'high' as QualityTier,
  modalOpen: false,
  tabHidden: false,
  startupPhase: 'shell-ready' as StartupPhase,
  threeReady: false,
  lenis: null as Lenis | null,
};

export function subscribeScroll(listener: Listener): () => void {
  scrollListeners.add(listener);
  return () => scrollListeners.delete(listener);
}

export function notifyScroll(): void {
  scrollListeners.forEach((fn) => fn());
}

export function subscribeStoreState(listener: Listener): () => void {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export function notifyStoreState(): void {
  stateListeners.forEach((fn) => fn());
}
