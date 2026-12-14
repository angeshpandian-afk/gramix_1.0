"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Html, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { CheckCircle2 } from "lucide-react";

interface OrbitPill {
  label: string;
  href: string;
  position: [number, number, number];
  accent: string;
}

const ORBIT_PILLS: OrbitPill[] = [
  { label: "Government Schemes", href: "/schemes", position: [-2.75, 0.95, 0.3], accent: "border-blue-300/80 text-blue-900" },
  { label: "Scholarships", href: "/schemes?category=Scholarship", position: [2.7, 1.0, -0.2], accent: "border-cyan-300/80 text-sky-900" },
  { label: "Career Guidance", href: "/career", position: [-2.95, -0.55, 0.55], accent: "border-indigo-300/80 text-indigo-900" },
  { label: "Job Opportunities", href: "/jobs", position: [2.85, -0.5, 0.45], accent: "border-slate-300/80 text-slate-900" },
  { label: "Agriculture Welfare", href: "/agriculture", position: [-1.45, -1.55, 0.7], accent: "border-emerald-300/80 text-emerald-900" },
  { label: "Personal AI Advisor", href: "/advisor", position: [1.55, -1.5, 0.65], accent: "border-amber-300/80 text-amber-900" },
];

function NetworkScene({ activeIndex }: { activeIndex: number }) {
  const wireRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (wireRef.current) {
      wireRef.current.rotation.y += delta * 0.22;
      wireRef.current.rotation.x = Math.sin(t * 0.3) * 0.15;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.18;
      ring1Ref.current.rotation.x = 1.1 + Math.sin(t * 0.4) * 0.08;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.14;
      ring2Ref.current.rotation.y = Math.cos(t * 0.35) * 0.25;
    }
    if (groupRef.current) {
      // Gentle mouse-responsive parallax without blocking scroll
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.16,
        0.04
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -state.pointer.y * 0.1,
        0.04
      );
    }
  });

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 5, 5]} intensity={1.3} color="#e0f2fe" />
      <pointLight position={[-4, -2, 3]} intensity={0.8} color="#38bdf8" />

      {/* Central glowing orb */}
      <Float speed={1.4} rotationIntensity={0.12} floatIntensity={0.28}>
        <mesh>
          <sphereGeometry args={[0.92, 48, 48]} />
          <meshStandardMaterial
            color="#2563eb"
            emissive="#0ea5e9"
            emissiveIntensity={0.65}
            roughness={0.18}
            metalness={0.25}
          />
        </mesh>

        {/* Outer geometric wireframe network inspired by AI-Q reference video */}
        <mesh ref={wireRef}>
          <icosahedronGeometry args={[1.68, 2]} />
          <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.42} />
        </mesh>

        {/* Orbital rings */}
        <mesh ref={ring1Ref} rotation={[1.1, 0.3, 0]}>
          <torusGeometry args={[2.15, 0.015, 16, 100]} />
          <meshBasicMaterial color="#0284c7" transparent opacity={0.35} />
        </mesh>
        <mesh ref={ring2Ref} rotation={[0.6, -0.5, 0.4]}>
          <torusGeometry args={[2.42, 0.012, 16, 100]} />
          <meshBasicMaterial color="#60a5fa" transparent opacity={0.25} />
        </mesh>

        {/* Central GRAMMIX AI label */}
        <Html center distanceFactor={8} zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none text-center">
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-base font-extrabold tracking-wider text-white drop-shadow-md backdrop-blur-sm">
              GRAMMIX AI
            </span>
          </div>
        </Html>
      </Float>

      <Sparkles count={45} scale={6.5} size={2.2} speed={0.35} color="#0ea5e9" opacity={0.55} />

      {/* Six gently floating glassmorphism pills */}
      {ORBIT_PILLS.map((pill, idx) => {
        const isActive = idx === activeIndex;
        return (
          <Float
            key={pill.label}
            speed={1.2 + (idx % 3) * 0.2}
            floatIntensity={0.25}
            rotationIntensity={0}
            position={pill.position}
          >
            <Html center distanceFactor={8} zIndexRange={[20, 1]}>
              <Link
                href={pill.href}
                className={`group flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-white/85 px-3.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:bg-white ${pill.accent} ${
                  isActive ? "ring-2 ring-emerald-400/80 shadow-cyan-200/70" : ""
                }`}
              >
                <span>{pill.label}</span>
                {isActive && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                )}
              </Link>
            </Html>
          </Float>
        );
      })}
    </group>
  );
}

function StaticHeroFallback({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-4 py-6">
      <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 via-sky-500 to-cyan-400 shadow-xl shadow-sky-300/50 ring-8 ring-sky-100">
        <span className="text-sm font-extrabold tracking-wide text-white">GRAMMIX AI</span>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {ORBIT_PILLS.map((pill, idx) => (
          <Link
            key={pill.label}
            href={pill.href}
            className={`flex items-center gap-1.5 rounded-full border bg-white/90 px-3.5 py-1.5 text-xs font-semibold shadow-sm transition hover:bg-blue-50 ${pill.accent} ${
              idx === activeIndex ? "ring-2 ring-emerald-400" : ""
            }`}
          >
            <span>{pill.label}</span>
            {idx === activeIndex && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Grammix3DHero() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ORBIT_PILLS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  const show3D = useMemo(() => webglReady && !reducedMotion, [webglReady, reducedMotion]);

  return (
    <section
      aria-label="GRAMMIX AI Interactive Hero"
      className="relative w-full overflow-hidden border-b border-sky-100 bg-gradient-to-b from-white via-sky-50/75 to-blue-50/70 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950"
    >
      <div className="mx-auto max-w-7xl px-4">
        <div className="relative h-[300px] sm:h-[340px] w-full touch-pan-y">
          {show3D ? (
            <Canvas
              camera={{ position: [0, 0, 6.2], fov: 44 }}
              dpr={[1, 1.5]}
              gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
              style={{ touchAction: "pan-y" }}
            >
              <NetworkScene activeIndex={activeIndex} />
            </Canvas>
          ) : (
            <StaticHeroFallback activeIndex={activeIndex} />
          )}
        </div>
      </div>
    </section>
  );
}
