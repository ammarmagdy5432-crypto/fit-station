import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Sparkles, useGLTF } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const MODEL_URL = '/assets/models/grilled-chicken.glb';
useGLTF.preload(MODEL_URL);

class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback || null;
    return this.props.children;
  }
}

// Keyframes along homepage scroll (0..1) choreographed around page sections
const KEYFRAMES = [
  // 0: Hero — centered spotlight in the open hero window
  { p: 0.0, x: 0, y: 0.35, z: 0.35, rx: 0.32, ry: 0.25, rz: 0.04, s: 1.05 },
  // 1: Menu & Offers two cards — glide smoothly to the right with dynamic tilt
  { p: 0.2, x: 1.55, y: 0.12, z: -0.25, rx: 0.48, ry: 1.75, rz: -0.14, s: 0.92 },
  // 2: 4 Category tiles — sweep across to the left with full spin
  { p: 0.38, x: -1.55, y: -0.05, z: 0.1, rx: 0.22, ry: 3.35, rz: 0.12, s: 0.96 },
  // 3: Chicken Meals 2-column gallery (top) — return right into the open center channel
  { p: 0.54, x: 0, y: 0.1, z: 0.55, rx: 0.58, ry: 4.5, rz: -0.05, s: 1.08 },
  // 4: Chicken Meals 2-column gallery (lower) — gentle opposite angle down center
  { p: 0.72, x: 0.15, y: -0.1, z: 0.45, rx: 0.28, ry: 5.9, rz: 0.08, s: 1.02 },
  // 5: Why Fit Station — drift gracefully to upper-right profile
  { p: 0.86, x: 1.35, y: 0.3, z: -0.2, rx: 0.36, ry: 7.1, rz: -0.1, s: 0.92 },
  // 6: Bottom Other Sections Strip — settle centered for finale
  { p: 1.0, x: 0, y: 0.08, z: 0.2, rx: 0.42, ry: 8.2, rz: 0, s: 0.98 },
];

function sampleKeyframes(progress) {
  const p = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    const a = KEYFRAMES[i];
    const b = KEYFRAMES[i + 1];
    if (p >= a.p && p <= b.p) {
      const span = b.p - a.p || 1;
      const rawT = (p - a.p) / span;
      // Smoothstep easing between waypoints
      const t = rawT * rawT * (3 - 2 * rawT);
      return {
        x: THREE.MathUtils.lerp(a.x, b.x, t),
        y: THREE.MathUtils.lerp(a.y, b.y, t),
        z: THREE.MathUtils.lerp(a.z, b.z, t),
        rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
        ry: THREE.MathUtils.lerp(a.ry, b.ry, t),
        rz: THREE.MathUtils.lerp(a.rz, b.rz, t),
        s: THREE.MathUtils.lerp(a.s, b.s, t),
      };
    }
  }
  return KEYFRAMES[KEYFRAMES.length - 1];
}

function GrilledChickenModel({ progressRef, mouseRef }) {
  const { scene } = useGLTF(MODEL_URL);
  const groupRef = useRef();
  const { viewport } = useThree();

  // Clone and auto-normalize bounding box so the model always fits perfectly regardless of export units
  const normalizedScene = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scaleFactor = 2.65 / maxDim;

    clone.position.set(-center.x * scaleFactor, -center.y * scaleFactor, -center.z * scaleFactor);
    clone.scale.setScalar(scaleFactor);

    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material.envMapIntensity = 0.8;
        }
      }
    });
    return clone;
  }, [scene]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const p = progressRef.current;
    const kf = sampleKeyframes(p);
    const t = clock.getElapsedTime();

    // Responsive horizontal amplitude & scale so mobile portrait screens stay cleanly framed
    const isNarrow = viewport.width < 5.5;
    const xMult = isNarrow ? 0.34 : 1.0;
    const baseScale = isNarrow ? 0.78 : 1.0;

    const targetX = kf.x * xMult + mouseRef.current.x * (isNarrow ? 0.08 : 0.22);
    const targetY = kf.y + Math.sin(t * 1.15) * 0.07 - mouseRef.current.y * 0.12;
    const targetZ = kf.z;

    const targetRx = kf.rx + mouseRef.current.y * 0.12;
    const targetRy = kf.ry + t * 0.14 + mouseRef.current.x * 0.22;
    const targetRz = kf.rz;
    const targetScale = kf.s * baseScale;

    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, 0.065);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 0.065);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 0.065);

    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRx, 0.065);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRy, 0.065);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRz, 0.065);

    const s = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.065);
    groupRef.current.scale.setScalar(s);
  });

  return (
    <>
      {/* Studio Culinary 3-Point + Brand Emerald Rim Lighting (100% local, zero external HDRI fetches) */}
      <ambientLight intensity={1.15} color="#fff9f0" />
      <hemisphereLight args={['#fffdf7', '#0e2416', 0.85]} />
      <directionalLight position={[5, 7, 6]} intensity={2.1} color="#fff3df" />
      <directionalLight position={[-6, 3, 4]} intensity={1.1} color="#78c832" />
      <directionalLight position={[0, -4, -5]} intensity={0.7} color="#129442" />
      <pointLight position={[0, 2, 4]} intensity={0.9} color="#ffffff" />

      <Sparkles
        count={26}
        scale={[7, 6, 4]}
        size={1.6}
        speed={0.2}
        opacity={0.32}
        color="#78c832"
      />

      <Float speed={1.1} rotationIntensity={0.08} floatIntensity={0.14}>
        <group ref={groupRef}>
          <primitive object={normalizedScene} />
        </group>
      </Float>
    </>
  );
}

export default function ScrollChicken3DBackground({ triggerRef }) {
  const progressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      if (!window.WebGLRenderingContext || (!c.getContext('webgl2') && !c.getContext('webgl'))) {
        setWebglOk(false);
      }
    } catch {
      setWebglOk(false);
    }
  }, []);

  useEffect(() => {
    const container = triggerRef?.current;
    if (!container) return;

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
      },
    });

    const onPointerMove = (e) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      };
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    ScrollTrigger.refresh();

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      trigger.kill();
    };
  }, [triggerRef]);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none bg-[#0A0E0C] overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle Brand Ambient Glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full blur-[150px] opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(18,148,66,0.38) 0%, rgba(120,200,50,0.12) 45%, rgba(10,14,12,0) 72%)',
        }}
      />

      {webglOk ? (
        <CanvasErrorBoundary
          fallback={
            <img
              src="/assets/fit-station-meals-final/grilled-chicken-breast.jpg"
              alt=""
              className="w-full h-full object-cover opacity-45"
            />
          }
        >
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0, 5.2], fov: 42 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', () => setWebglOk(false));
            }}
          >
            <Suspense fallback={null}>
              <GrilledChickenModel progressRef={progressRef} mouseRef={mouseRef} />
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <img
          src="/assets/fit-station-meals-final/grilled-chicken-breast.jpg"
          alt=""
          className="w-full h-full object-cover opacity-45"
        />
      )}

      {/* Soft cinematic scrims so foreground text stays super readable */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0A0E0C]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0A0E0C]/85 to-transparent" />
    </div>
  );
}
