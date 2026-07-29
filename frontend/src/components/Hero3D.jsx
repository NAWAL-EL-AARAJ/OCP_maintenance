import { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useScroll, useMotionValueEvent } from "framer-motion";
import * as THREE from "three";

// Dragline minier stylisé (chenilles, plateforme, cabine + contrepoids, bras, câble, benne)
function DraglineRig({ progressRef }) {
  const rigRef = useRef(null);
  const houseRef = useRef(null);
  const boomRef = useRef(null);

  useFrame((_, delta) => {
    const rig = rigRef.current;
    const house = houseRef.current;
    const boom = boomRef.current;
    if (!rig || !house || !boom) return;

    // La cabine pivote lentement sur la plateforme, comme une vraie machine au travail
    house.rotation.y += delta * 0.15;

    const p = progressRef.current;

    // Le bras se lève/s'abaisse au fil du scroll (mouvement de creusage)
    boom.rotation.z = THREE.MathUtils.lerp(-0.55, -0.12, p);

    // La machine descend, rétrécit et pivote légèrement en sortant de la section
    rig.position.y = THREE.MathUtils.lerp(0.3, -2.4, p);
    rig.rotation.y = THREE.MathUtils.lerp(0, Math.PI * 0.35, p);
    rig.scale.setScalar(THREE.MathUtils.lerp(1, 0.6, p));
  });

  return (
    <group ref={rigRef}>
      <Float speed={1.2} rotationIntensity={0.12} floatIntensity={0.55}>
        <group position={[-1.2, 0, 0]}>
          {/* Chenilles */}
          <mesh position={[0, -1.05, 0.55]}>
            <boxGeometry args={[2.6, 0.42, 0.55]} />
            <meshStandardMaterial color="#1f2937" metalness={0.4} roughness={0.6} />
          </mesh>
          <mesh position={[0, -1.05, -0.55]}>
            <boxGeometry args={[2.6, 0.42, 0.55]} />
            <meshStandardMaterial color="#1f2937" metalness={0.4} roughness={0.6} />
          </mesh>

          {/* Plateforme tournante */}
          <mesh position={[0, -0.7, 0]}>
            <cylinderGeometry args={[1.5, 1.6, 0.3, 24]} />
            <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.35} />
          </mesh>

          {/* Cabine + contrepoids + bras (tournent ensemble) */}
          <group ref={houseRef} position={[0, -0.7, 0]}>
            <mesh position={[0.15, 0.35, 0]}>
              <boxGeometry args={[1.5, 1.1, 1.3]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.3} />
            </mesh>
            {/* Vitre cabine */}
            <mesh position={[0.85, 0.4, 0]}>
              <boxGeometry args={[0.05, 0.5, 0.9]} />
              <meshStandardMaterial color="#0f172a" metalness={0.2} roughness={0.1} />
            </mesh>
            {/* Contrepoids */}
            <mesh position={[-0.95, 0.15, 0]}>
              <boxGeometry args={[0.7, 0.7, 1.4]} />
              <meshStandardMaterial color="#374151" metalness={0.5} roughness={0.5} />
            </mesh>

            {/* Bras (boom), pivote pour simuler le creusage */}
            <group ref={boomRef} position={[0.5, 0.75, 0]} rotation={[0, 0, -0.35]}>
              <mesh position={[1.9, 0, 0]}>
                <boxGeometry args={[3.8, 0.28, 0.28]} />
                <meshStandardMaterial
                  color="#f97316"
                  metalness={0.7}
                  roughness={0.25}
                  emissive="#7c2d12"
                  emissiveIntensity={0.15}
                />
              </mesh>
              {/* Câble */}
              <mesh position={[3.7, -0.85, 0]} rotation={[0, 0, 0.15]}>
                <cylinderGeometry args={[0.02, 0.02, 1.6, 6]} />
                <meshStandardMaterial color="#111827" metalness={0.3} roughness={0.7} />
              </mesh>
              {/* Benne (bucket) */}
              <mesh position={[3.85, -1.65, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.55, 0.75, 4]} />
                <meshStandardMaterial color="#1f2937" metalness={0.55} roughness={0.4} />
              </mesh>
            </group>
          </group>
        </group>
      </Float>
    </group>
  );
}

function Scene({ progressRef }) {
  return (
    <>
      <ambientLight intensity={0.55} color="#94a3b8" />
      <directionalLight position={[4, 5, 3]} intensity={1.5} color="#fdba74" />
      <pointLight position={[-4, -2, -3]} intensity={1.1} color="#ea580c" />
      <DraglineRig progressRef={progressRef} />
    </>
  );
}

export default function Hero3D() {
  const containerRef = useRef(null);
  const progressRef = useRef(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    progressRef.current = v;
  });

  useEffect(() => {
    progressRef.current = scrollYProgress.get();
  }, [scrollYProgress]);

  return (
    <section
      ref={containerRef}
      className="relative h-[140vh] bg-gradient-to-b from-gray-900 via-gray-950 to-gray-950 overflow-hidden"
    >
      <div className="sticky top-0 h-screen w-full">
        <Canvas
          camera={{ position: [0, 0.3, 7.5], fov: 38 }}
          dpr={[1, 2]}
          gl={{ antialias: true }}
        >
          <Scene progressRef={progressRef} />
        </Canvas>

        {/* Grille industrielle discrète */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #f97316 1px, transparent 1px), linear-gradient(to bottom, #f97316 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-gray-950 via-transparent to-gray-950/40" />

        {/* Overlay titre */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-orange-500/30 bg-orange-500/10 text-orange-400 text-xs font-semibold tracking-[0.25em] uppercase mb-6">
            Groupe OCP
          </span>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-gray-100">
            OCP <span className="text-orange-500">Maintenance</span> Prédictive
          </h1>
          <p className="mt-5 max-w-xl text-gray-400 text-sm sm:text-base tracking-wide uppercase">
            Surveillance industrielle · Intelligence artificielle · Fiabilité du parc machines
          </p>
        </div>
      </div>
    </section>
  );
}
