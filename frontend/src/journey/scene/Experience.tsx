import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { lazy, Suspense, useEffect, useState } from "react";
import * as THREE from "three";
import type { Tier } from "@/lib/capabilities";
import { ALCOVE, HALL, STOPS } from "../layout";
import { rig, setUI, useUI } from "../state";
import Opening from "./Opening";

// The eye ships first. Everything behind it arrives while you are looking at it.
const Brain = lazy(() => import("./Brain"));
const Hall = lazy(() => import("./Hall"));

const from = new THREE.Vector3(), at = new THREE.Vector3(), p2 = new THREE.Vector3(), l2 = new THREE.Vector3();
const ANGLE: Record<string, number> = { nivaas: 0.5, ansme: 0.2, specora: 0.42, "kal-kar": 0.26 };
/** Asked for by name in the address, so leave it alone. */
const FIXED = new URLSearchParams(location.search).has("q");
const drift = { x: 0, y: 0 };

function CameraRig() {
  const { camera, size } = useThree();
  const world = useUI().world;
  const stop = STOPS.find((s) => s.id === world);
  const [last, setLast] = useState(stop);
  if (stop && stop !== last) setLast(stop);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const a = size.width / size.height;
    cam.fov = a < 0.8 ? 62 : a < 1.3 ? 52 : 42;
    cam.updateProjectionMatrix();
  }, [camera, size]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 3.2);
    drift.x += (rig.pointer.x - drift.x) * k;
    drift.y += (rig.pointer.y - drift.y) * k;
    const loose = THREE.MathUtils.smoothstep(rig.arrive, 0.3, 1);
    from.set(rig.x + drift.x * 0.22 * loose, rig.y + drift.y * 0.12 * loose, rig.z);
    at.set(rig.lx + drift.x * 0.5 * loose, rig.ly + drift.y * 0.25 * loose, rig.lz);
    if (rig.inside > 0 && last) {
      const e = THREE.MathUtils.smootherstep(rig.inside, 0, 1);
      const tall = size.width / size.height < 0.9;
      const a = (-(ANGLE[last.id] ?? 0.5) * (tall ? 0.5 : 1) + drift.x * 0.15) * last.side;
      const r = tall ? 5.3 : 4.5;
      p2.set(last.side * (ALCOVE.x + 0.35) - last.side * Math.cos(a) * r, HALL.floor + (tall ? 2.6 : 2.05) + drift.y * 0.5, last.z + Math.sin(a) * r * -last.side);
      l2.set(last.side * (ALCOVE.x + (tall ? 0.1 : 0)), HALL.floor + (tall ? 0.35 : 0.95), last.z - (tall ? 0 : 0.55));
      from.lerp(p2, e);
      at.lerp(l2, e);
    }
    camera.position.copy(from);
    camera.lookAt(at);
    // Slide the picture aside, so the words have somewhere to stand.
    const { width: w, height: h } = size, e = rig.inside, wide = w > 760;
    const aside = rig.lx / 6.2, hall = wide ? -aside * 0.1 : 0;
    const ox = wide ? THREE.MathUtils.lerp(hall, -0.16, e) : 0;
    const oy = wide ? 0 : THREE.MathUtils.lerp(Math.abs(aside) * 0.13, 0.12, e);
    (camera as THREE.PerspectiveCamera).setViewOffset(w, h, ox * w, oy * h, w, h);
  });
  return null;
}

/** Compiles what was just mounted before it is needed, so the glass never stutters on entry. */
function Ready() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let alive = true;
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    const done = gl.compileAsync(scene, camera);
    hidden.forEach((o) => (o.visible = false));
    done.catch(() => undefined).then(() => alive && setUI({ ready: true }));
    return () => { alive = false; };
  }, [gl, scene, camera]);
  return null;
}

export default function Experience({ tier, onSlow }: { tier: Tier; onSlow: () => void }) {
  const { paused } = useUI();
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio || 1, tier === "high" ? 1.75 : 1.25));
  return (
    <Canvas
      aria-hidden="true"
      dpr={dpr}
      frameloop={paused ? "never" : "always"}
      camera={{ position: [0, 0, 4], fov: 42, near: 0.05, far: 60 }}
      gl={{ antialias: tier === "low", powerPreference: "high-performance", toneMapping: THREE.NoToneMapping, alpha: false }}
    >
      <color attach="background" args={["#060403"]} />
      <fogExp2 attach="fog" args={["#0a0605", 0.055]} />
      {!FIXED && (
        <PerformanceMonitor
          flipflops={2}
          onDecline={() => { if (dpr > 1) setDpr(1); else if (tier === "high") onSlow(); else setDpr(0.8); }}
        />
      )}
      <CameraRig />
      <Opening tier={tier} />
      <Suspense fallback={null}>
        <Brain tier={tier} />
        <Hall tier={tier} />
        <Ready />
      </Suspense>
      {tier === "high" && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur intensity={0.62} luminanceThreshold={0.5} luminanceSmoothing={0.3} radius={0.72} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
