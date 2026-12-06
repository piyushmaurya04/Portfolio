import { memo, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DeveloperModel } from './DeveloperModel';
import { CameraRig } from './CameraRig';
import { Lighting } from './Lighting';
import { PostFX } from './PostFX';
import { HERO_STATE } from '../animation/sceneConfig';
import { scrollStore, subscribeStoreState } from '../animation/scrollStore';
import { markThreeReady } from '../lib/perfDiagnostics';
import { isSoftwareRenderer } from '../lib/deviceTier';

interface WebGLSceneProps {
  simplified: boolean;
  elevated?: boolean;
  onSoftwareRenderer?: () => void;
}

/**
 * Coordinates WebGL frameloop suspension when the tab is hidden and demand-only
 * rendering under prefers-reduced-motion, plus graceful context loss recovery
 * once the suspended 3D model subtree has mounted.
 */
function SceneLifecycleController({ onContextRestore }: { onContextRestore: () => void }) {
  const { gl, setFrameloop, invalidate } = useThree();
  const onRestoreRef = useRef(onContextRestore);
  onRestoreRef.current = onContextRestore;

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
      onRestoreRef.current();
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
const SceneCanvas = memo(function SceneCanvas({
  onSoftwareRenderer,
}: {
  onSoftwareRenderer?: () => void;
}) {
  const onSoftwareRef = useRef(onSoftwareRenderer);
  onSoftwareRef.current = onSoftwareRenderer;
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const [restoreEpoch, setRestoreEpoch] = useState(0);

  const handleContextRestore = useCallback(() => {
    setRestoreEpoch((n) => n + 1);
  }, []);

  // Work around @react-three/fiber unmountComponentAtNode skipping renderer.dispose(),
  // which otherwise leaves webglcontext* listeners and GPU caches attached to detached canvases.
  useEffect(() => {
    return () => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      setTimeout(() => {
        if (!renderer.domElement.isConnected) {
          renderer.dispose();
          renderer.domElement.width = 0;
          renderer.domElement.height = 0;
          if (rendererRef.current === renderer) {
            rendererRef.current = null;
          }
        }
      }, 600);
    };
  }, []);

  return (
    <Canvas
      className="pointer-events-none"
      dpr={[1, 1.6]}
      resize={{ scroll: false }}
      gl={(canvas) => {
        const attrs: WebGLContextAttributes = {
          antialias: true,
          powerPreference: 'high-performance',
          alpha: true,
        };
        const targetCanvas = canvas as HTMLCanvasElement;
        // Acquire the single hardware-qualified WebGL context directly so we avoid creating a
        // throwaway probe context in App while still flagging software-only drivers.
        const hwContext =
          targetCanvas.getContext('webgl2', { ...attrs, failIfMajorPerformanceCaveat: true }) ??
          targetCanvas.getContext('webgl', { ...attrs, failIfMajorPerformanceCaveat: true });
        const context =
          hwContext ??
          targetCanvas.getContext('webgl2', attrs) ??
          targetCanvas.getContext('webgl', attrs);
        if (!context) {
          throw new Error('Error creating WebGL context.');
        }
        if (!hwContext || isSoftwareRenderer(context)) {
          queueMicrotask(() => onSoftwareRef.current?.());
        }

        const renderer = new THREE.WebGLRenderer({
          canvas: targetCanvas,
          context,
          ...attrs,
        });
        // Skip synchronous gl.getShaderInfoLog/getProgramInfoLog stalls in production builds.
        renderer.debug.checkShaderErrors = import.meta.env.DEV;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.85;
        rendererRef.current = renderer;
        return renderer;
      }}
      camera={{ position: HERO_STATE.camPos, fov: 35, near: 0.1, far: 100 }}
    >
      {/* Warm up Environment PMREM and PostFX passes immediately while GLB downloads/parses */}
      <Lighting key={restoreEpoch} />
      <CameraRig />
      <PostFX />
      <Suspense fallback={null}>
        <DeveloperModel />
        <SceneLifecycleController onContextRestore={handleContextRestore} />
      </Suspense>
    </Canvas>
  );
});

/** One persistent, fixed full-viewport canvas that all sections scroll over. */
export function WebGLScene({ simplified, elevated = false, onSoftwareRenderer }: WebGLSceneProps) {
  if (simplified) return null;

  return (
    <div className={`pointer-events-none fixed inset-0 ${elevated ? 'z-[20]' : 'z-[2]'}`} aria-hidden="true">
      <SceneCanvas onSoftwareRenderer={onSoftwareRenderer} />
    </div>
  );
}
