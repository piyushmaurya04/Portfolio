import { memo, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sampleScene, HERO_STATE } from '../animation/sceneConfig';
import { scrollStore } from '../animation/scrollStore';

const target = new THREE.Vector3();
const desired = new THREE.Vector3();

/** Drives the default camera from the sampled scene state with light damping and pointer parallax. */
export const CameraRig = memo(function CameraRig() {
  const { camera } = useThree();
  const smoothed = useRef(false);
  const pointer = useRef({ targetX: 0, targetY: 0, x: 0, y: 0 });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || window.innerWidth === 0 || window.innerHeight === 0) return;
      pointer.current.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.targetY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onPointerLeave = () => {
      pointer.current.targetX = 0;
      pointer.current.targetY = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const s = scrollStore.reducedMotion ? HERO_STATE : sampleScene(scrollStore.modelProgress);
    const p = pointer.current;

    if (scrollStore.reducedMotion) {
      p.x = 0;
      p.y = 0;
    } else {
      const pEase = 1 - Math.pow(0.01, delta);
      p.x += (p.targetX - p.x) * pEase;
      p.y += (p.targetY - p.y) * pEase;
    }

    desired.set(s.camPos[0] + p.x * 0.22, s.camPos[1] - p.y * 0.14, s.camPos[2]);
    target.set(s.camTarget[0] + p.x * 0.22, s.camTarget[1] - p.y * 0.14, s.camTarget[2]);

    if (!smoothed.current || scrollStore.reducedMotion) {
      camera.position.copy(desired);
      smoothed.current = true;
    } else {
      const d = 1 - Math.pow(0.0015, delta); // frame-rate independent damping
      camera.position.lerp(desired, d);
    }
    camera.lookAt(target);
  });

  return null;
});
