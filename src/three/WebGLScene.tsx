import { memo, Suspense, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DeveloperModel } from './DeveloperModel';
import { CameraRig } from './CameraRig';
import { Lighting } from './Lighting';
import { PostFX } from './PostFX';
import { HERO_STATE } from '../animation/sceneConfig';
import { scrollStore, subscribeStoreState } from '../animation/scrollStore';
import { markThreeReady } from '../lib/perfDiagnostics';

interface WebGLSceneProps {
  simplified: boolean;
  elevated?: boolean;
}

/**
 * Coordinates WebGL frameloop suspension when the tab is hidden and demand-only
 * rendering under prefers-reduced-motion, plus graceful context loss recovery.
 */
function SceneLifecycleController() {
  const { gl, setFrameloop, invalidate } = useThree();

  useEffect(() => {
    scrollStore.threeReady = true;
    markThreeReady();

    const syncLoop = () => {
      if (scrollStore.tabHidden) {
        setFrameloop('never');
      } else if (scrollStore.reducedMotion) {
        setFrameloop('demand');
        invalidate();
      } else {
        setFrameloop('always');
      }
    };

    syncLoop();
    const unsub = subscribeStoreState(syncLoop);

    const canvas = gl.domElement;
    const onContextLost = (event: Event) => {
      event.preventDefault();
    };
    const onContextRestored = () => {
      syncLoop();
      invalidate();
    };

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    return () => {
      scrollStore.threeReady = false;
      unsub();
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
    };
  }, [gl, invalidate, setFrameloop]);

  return null;
}

/**
 * Memoized Canvas subtree so z-index wrapper transitions (e.g. entering Experience)
 * never trigger React re-renders or Environment cubemap regeneration.
 */
const SceneCanvas = memo(function SceneCanvas() {
  return (
    <Canvas
      className="pointer-events-none"
      dpr={[1, 1.6]}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
      camera={{ position: HERO_STATE.camPos, fov: 35, near: 0.1, far: 100 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.85;
      }}
    >
      <SceneLifecycleController />
      <Suspense fallback={null}>
        <Lighting />
        <DeveloperModel />
        <CameraRig />
        <PostFX />
      </Suspense>
    </Canvas>
  );
});

/** One persistent, fixed full-viewport canvas that all sections scroll over. */
export function WebGLScene({ simplified, elevated = false }: WebGLSceneProps) {
  if (simplified) return null;

  return (
    <div className={`pointer-events-none fixed inset-0 ${elevated ? 'z-[20]' : 'z-[2]'}`} aria-hidden="true">
      <SceneCanvas />
    </div>
  );
}
