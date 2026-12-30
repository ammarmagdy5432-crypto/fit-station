import React, { Suspense, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import { RotateCw, Sun, Moon, Layers } from 'lucide-react';

const RIGHT_URL = '/assets/models/grilled-half-chicken-right.glb';
const LEFT_URL = '/assets/models/grilled-half-chicken-left.glb';

useGLTF.preload(RIGHT_URL);
useGLTF.preload(LEFT_URL);

function HalfModel({ url, offsetX = 0 }) {
  const { scene } = useGLTF(url);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scaleFactor = 2.4 / maxDim;

    clone.position.set(-center.x * scaleFactor, -center.y * scaleFactor, -center.z * scaleFactor);
    clone.scale.setScalar(scaleFactor);
    clone.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  return (
    <group position={[offsetX, 0, 0]}>
      <primitive object={normalized} />
    </group>
  );
}

export default function ModelPreviewPage() {
  const [view, setView] = useState('both'); // both | right | left
  const [split, setSplit] = useState(0.55); // distance between halves
  const [autoRotate, setAutoRotate] = useState(true);
  const [darkBg, setDarkBg] = useState(true);
  const [lightPower, setLightPower] = useState(1.2);

  return (
    <main
      className={`min-h-[calc(100vh-112px)] flex flex-col transition-colors ${
        darkBg ? 'bg-[#0A0E0C] text-white' : 'bg-[#F2F4EF] text-[#111814]'
      }`}
    >
      {/* Top Controls Bar */}
      <div className="max-w-7xl mx-auto w-full px-4 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'both', label: 'الوجبة كاملة (النصفان)' },
            { id: 'right', label: 'النصف الأيمن' },
            { id: 'left', label: 'النصف الأيسر' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setView(btn.id)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                view === btn.id
                  ? 'bg-[#129442] text-white shadow-md'
                  : darkBg
                  ? 'bg-white/10 text-neutral-200 hover:bg-white/20'
                  : 'bg-white border border-neutral-300 text-[#111814]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          {view === 'both' && (
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
              <Layers className="w-3.5 h-3.5 text-[#78C832]" />
              <span>المسافة بين النصفين</span>
              <input
                type="range"
                min="0"
                max="2.2"
                step="0.05"
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
                className="w-24 accent-[#78C832]"
              />
            </label>
          )}

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15">
            <Sun className="w-3.5 h-3.5 text-[#78C832]" />
            <span>الإضاءة</span>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.1"
              value={lightPower}
              onChange={(e) => setLightPower(Number(e.target.value))}
              className="w-20 accent-[#78C832]"
            />
          </label>

          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full cursor-pointer ${
              autoRotate ? 'bg-[#78C832] text-[#0A0E0C]' : 'bg-white/10 border border-white/15'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>دوران تلقائي</span>
          </button>

          <button
            onClick={() => setDarkBg((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 border border-white/15 cursor-pointer"
          >
            {darkBg ? <Sun className="w-3.5 h-3.5 text-[#78C832]" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{darkBg ? 'خلفية فاتحة' : 'خلفية داكنة'}</span>
          </button>
        </div>
      </div>

      {/* Full 360° Interactive 3D Viewport */}
      <div className="flex-1 relative min-h-[75vh] w-full cursor-grab active:cursor-grabbing">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.4, 5.2], fov: 42 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={1.1 * lightPower} color="#fff9f0" />
          <hemisphereLight args={['#ffffff', '#1d2b22', 0.85 * lightPower]} />
          <directionalLight position={[5, 8, 6]} intensity={2.0 * lightPower} color="#fff5e6" />
          <directionalLight position={[-6, 4, -4]} intensity={1.1 * lightPower} color="#e6ffec" />
          <pointLight position={[0, -3, 4]} intensity={0.6 * lightPower} />

          <Suspense fallback={null}>
            {view === 'both' && (
              <>
                <HalfModel url={LEFT_URL} offsetX={-split} />
                <HalfModel url={RIGHT_URL} offsetX={split} />
              </>
            )}
            {view === 'right' && <HalfModel url={RIGHT_URL} offsetX={0} />}
            {view === 'left' && <HalfModel url={LEFT_URL} offsetX={0} />}
            <ContactShadows position={[0, -1.4, 0]} opacity={0.45} scale={8} blur={2.4} />
          </Suspense>

          <OrbitControls
            enableDamping
            dampingFactor={0.06}
            autoRotate={autoRotate}
            autoRotateSpeed={1.6}
            minDistance={2.2}
            maxDistance={10}
          />
        </Canvas>

        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-semibold border border-white/10">
          اسحب بالماوس أو بالإصبع للتدوير 360° • التكبير والتصغير بعجلة الماوس
        </div>
      </div>
    </main>
  );
}
