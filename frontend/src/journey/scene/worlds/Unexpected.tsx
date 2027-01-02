import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Tier } from "@/lib/capabilities";
import { getWorlds } from "../../state";
import { COMMON, OUTPUT } from "../glsl";

const LAMPS = 6;

/** Lets a clock hang over an invisible edge. Time, but tired. */
function droop<T extends THREE.BufferGeometry>(g: T, edge: number, amount: number): T {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), over = Math.max(0, edge - y);
    if (!over) continue;
    const a = Math.min(1.45, over * amount), r = 1 / amount;
    p.setY(i, edge - Math.sin(a) * r - Math.max(0, over - a * r) * 0.15);
    p.setZ(i, p.getZ(i) - (1 - Math.cos(a)) * r + Math.sin(p.getX(i) * 9) * 0.03 * over);
  }
  g.computeVertexNormals();
  return g;
}

function dialTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#efdcb8"; g.fillRect(0, 0, 512, 512);
  g.translate(256, 256); g.fillStyle = "#23140b"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "54px 'Bodoni Moda Variable', Georgia, serif";
  ["कल", "I", "II", "III", "IV", "V", "कल", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2; g.fillText(n, Math.sin(a) * 186, -Math.cos(a) * 186);
  });
  for (let i = 0; i < 60; i++) { g.save(); g.rotate((i / 60) * Math.PI * 2); g.fillRect(-1.5, -240, i % 5 ? 2 : 5, i % 5 ? 10 : 18); g.restore(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const KITES: [number, number, number, string][] = [[-1.75, 3.25, -1.2, "#c8451d"], [-0.5, 3.45, -2.2, "#e59335"], [2.15, 3.3, -0.9, "#a3341a"]];
const CLOCKS: { p: [number, number, number]; r: [number, number, number]; s: number; sag?: number; rate: number }[] = [
  { p: [-1.6, 1.95, -1.0], r: [0.1, 0.45, -0.18], s: 0.62, sag: 1.9, rate: 1 },
  { p: [-0.1, 2.5, -1.3], r: [-0.05, -0.05, 0.12], s: 0.95, rate: -0.6 },
  { p: [0.95, 3.3, -1.9], r: [0.25, -0.1, 0.1], s: 0.55, sag: 1.4, rate: 0.3 },
  { p: [-2.15, 1.25, -0.5], r: [0, 0.8, 0.35], s: 0.36, rate: 3 },
  { p: [2.2, 1.0, 0.1], r: [0.1, -0.9, -0.3], s: 0.34, sag: 2.4, rate: -2 },
  { p: [-0.95, 2.95, -2.1], r: [-0.15, 0.2, -0.4], s: 0.34, rate: 6 },
];

export default function Unexpected({ tier }: { tier: Tier }) {
  const autoSrc = useGLTF("/models/auto.glb").scene;
  const auto = useMemo(() => {
    const a = autoSrc.clone(true);
    a.traverse((o) => { if (o.name === "far") o.visible = false; });
    const box = new THREE.Box3();
    a.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible && o.parent?.visible) box.expandByObject(o); });
    const size = box.getSize(new THREE.Vector3()), k = 0.78 / Math.max(size.x, size.y, size.z);
    a.scale.setScalar(k);
    a.position.set(0, -box.min.y * k, 0);
    return a;
  }, [autoSrc]);
  const wheel = useRef<THREE.Group>(null!);
  const hands = useRef<(THREE.Group | null)[]>([]);
  const bulbs = useRef<(THREE.Mesh | null)[]>([]);
  const pools = useRef<(THREE.Mesh | null)[]>([]);
  const floaters = useRef<(THREE.Group | null)[]>([]);
  const furniture = useGLTF(["/models/sofa.glb", "/models/plant.glb"]);
  const [sofa, plant] = useMemo(() => furniture.map((f) => f.scene.clone(true)), [furniture]);
  useMemo(() => {
    sofa.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: "#b4532a", roughness: 0.85 }); });
    plant.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: m.name.includes("base") || m.name.includes("pot") ? "#d9a86a" : "#8a7a3c", roughness: 0.8, side: THREE.DoubleSide }); });
  }, [sofa, plant]);
  const couch = useRef<THREE.Group>(null!);
  const kites = useRef<(THREE.Group | null)[]>([]);
  const pages = useMemo(() => {
    const n = tier === "high" ? 46 : 24, g = new THREE.PlaneGeometry(0.2, 0.25, 3, 4), a = new Float32Array(n * 4);
    for (let i = 0; i < a.length; i++) a[i] = (Math.sin(i * 91.7) * 43758.5) % 1;
    g.setAttribute("aS", new THREE.InstancedBufferAttribute(a.map(Math.abs), 4));
    const c = document.createElement("canvas"); c.width = 160; c.height = 200;
    const x = c.getContext("2d")!;
    x.fillStyle = "#f3e2c2"; x.fillRect(0, 0, 160, 200); x.fillStyle = "#b5431d"; x.fillRect(0, 0, 160, 44);
    x.fillStyle = "#2a150b"; x.font = "700 92px 'Nirmala UI', 'Noto Sans Devanagari', 'Kohinoor Devanagari', sans-serif"; x.textAlign = "center"; x.fillText("कल", 80, 148);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    return { n, g, map };
  }, [tier]);
  const rush = useMemo(() => ({ value: 0 }), []);
  const checker = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 1024;
    const x = c.getContext("2d")!;
    x.translate(512, 512);
    for (let r = 0; r < 7; r++) for (let k = 0; k < 24; k++) {
      x.fillStyle = (r + k) % 2 ? "#e9c38c" : "#7a2f14"; x.beginPath(); x.moveTo(0, 0);
      x.arc(0, 0, 512 - r * 64, (k / 24) * 6.2832 + r * 0.13, ((k + 1) / 24) * 6.2832 + r * 0.13); x.fill();
    }
    x.fillStyle = "#7a2f14"; x.beginPath(); x.arc(0, 0, 64, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => () => { pages.g.dispose(); pages.map.dispose(); checker.dispose(); }, [pages, checker]);
  const time = useMemo(() => ({ value: 0 }), []);
  const spin = useRef(0);
  const dial = useMemo(dialTexture, []);

  const parts = useMemo(() => {
    const seg = tier === "high" ? 56 : 32;
    const clock = (sag?: number) => {
      const face = new THREE.PlaneGeometry(1, 1, seg, seg), rim = new THREE.TorusGeometry(0.5, 0.035, 10, seg * 2);
      return sag ? { face: droop(face, 0.02, sag), rim: droop(rim, 0.02, sag) } : { face, rim };
    };
    const ticks: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 60; i++) {
      const big = i % 5 === 0;
      const b = new THREE.BoxGeometry(big ? 0.03 : 0.01, 0.012, big ? 0.2 : 0.09);
      b.translate(0, 0, -1.82 + (big ? 0.05 : 0)).rotateY(-(i / 60) * Math.PI * 2);
      ticks.push(b);
    }
    // cutting chai: a small ribbed glass that has solved more problems than most software
    const cup = new THREE.LatheGeometry([[0.0, 0], [0.15, 0], [0.165, 0.03], [0.17, 0.2], [0.215, 0.46], [0.205, 0.46], [0.158, 0.2], [0.15, 0.045], [0, 0.045]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const tea = new THREE.LatheGeometry([[0, 0.05], [0.148, 0.05], [0.156, 0.2], [0.192, 0.385], [0, 0.385]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
    return { clocks: CLOCKS.map((c) => clock(c.sag)), ticks: mergeGeometries(ticks), cup, tea };
  }, [tier]);
  useEffect(() => () => { dial.dispose(); parts.clocks.forEach((c) => { c.face.dispose(); c.rim.dispose(); }); parts.ticks.dispose(); parts.cup.dispose(); parts.tea.dispose(); }, [dial, parts]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    time.value += d;
    const w = getWorlds(), t = time.value, k = 1 - Math.exp(-d * 3.5);
    spin.current += (w.kal * Math.PI * 4 - spin.current) * k; // tomorrow arrives quickly and changes nothing
    rush.value = spin.current * 0.12;
    couch.current.position.y = 2.15 + Math.sin(t * 0.45) * 0.09;
    couch.current.rotation.z = 0.2 + Math.sin(t * 0.37) * 0.07;
    kites.current.forEach((g, i) => { if (g) { g.rotation.z = (i - 1) * 0.35 + Math.sin(t * 0.9 + i * 2) * 0.16; g.position.x = KITES[i][0] + Math.sin(t * 0.5 + i) * 0.12; } });
    wheel.current.rotation.y = -t * 0.12 - spin.current * 0.5;
    CLOCKS.forEach((c, i) => {
      const h = hands.current[i], f = floaters.current[i];
      if (h) {
        const beat = Math.floor(t * 1.6 + i * 0.3) / 1.6;
        h.children[0].rotation.z = -(beat * 0.25 * c.rate + i * 1.3 + spin.current * 2);
        h.children[1].rotation.z = -(beat * 0.02 * c.rate + i * 2.1 + spin.current);
      }
      if (f) f.position.y = c.p[1] + Math.sin(t * 0.5 + i * 1.7) * 0.05;
    });
    for (let i = 0; i < LAMPS; i++) {
      const on = i < w.lamps ? 1 : 0;
      const b = bulbs.current[i]?.material as THREE.MeshBasicMaterial | undefined, p = pools.current[i]?.material as THREE.MeshBasicMaterial | undefined;
      if (b) b.color.lerp(on ? LIT : UNLIT, k);
      if (p) p.opacity += (on * 0.55 - p.opacity) * k;
    }
  });

  return (
    <group>
      <mesh position-y={0.06}><cylinderGeometry args={[2.05, 2.15, 0.12, 96]} /><meshStandardMaterial color="#8a4a24" metalness={0.7} roughness={0.35} /></mesh>
      <mesh position-y={0.1215} rotation-x={-Math.PI / 2}><circleGeometry args={[2.04, 96]} /><meshStandardMaterial map={checker} roughness={0.5} /></mesh>
      {/* Where the procrastinating happens. It has its own plant. */}
      <group ref={couch} position={[1.25, 2.15, -1.25]} rotation={[0.05, -0.55, 0.2]} scale={0.72}>
        <primitive object={sofa} />
        <group position={[-0.5, 0.42, 0]} rotation-z={-0.12} scale={0.5}><primitive object={plant} /></group>
      </group>
      {KITES.map(([x, y, z, c], i) => (
        <group key={c} ref={(g) => { kites.current[i] = g; }} position={[x, y, z]} scale={i === 1 ? 0.8 : 1}>
          <mesh rotation-z={Math.PI / 4}><planeGeometry args={[0.36, 0.36]} /><meshBasicMaterial color={c} side={THREE.DoubleSide} /></mesh>
          <mesh position-z={0.004} rotation-z={Math.PI / 4}><planeGeometry args={[0.15, 0.15]} /><meshBasicMaterial color="#f6dfb6" side={THREE.DoubleSide} /></mesh>
          {[0, 1, 2, 3].map((k) => <mesh key={k} position={[Math.sin(k * 1.3) * 0.05, -0.31 - k * 0.11, 0]} rotation-z={k}><planeGeometry args={[0.07, 0.035]} /><meshBasicMaterial color={k % 2 ? "#f6dfb6" : c} side={THREE.DoubleSide} /></mesh>)}
        </group>
      ))}
      {/* Calendar pages, falling up. Pressing Kal makes them hurry. */}
      <instancedMesh args={[pages.g, undefined, pages.n]} frustumCulled={false}>
        <shaderMaterial side={THREE.DoubleSide} uniforms={{ uTime: time, uRush: rush, uMap: { value: pages.map } }}
          vertexShader={`attribute vec4 aS; uniform float uTime,uRush; varying vec2 vU; varying float vF; void main(){ vU=uv; float a=aS.x*6.283, r=.5+aS.y*1.9; float go=uTime*.06*(.6+aS.w)+uRush*(.3+aS.w*.4)+aS.z; float y=fract(go); float t=aS.w*6.283+go*9.;
            vec3 p=position; p.z+=sin(position.y*9.+t)*.03; float c=cos(t),s=sin(t); p.yz=mat2(c,s,-s,c)*p.yz; c=cos(a+t*.3); s=sin(a+t*.3); p.xz=mat2(c,s,-s,c)*p.xz; p*=smoothstep(0.,.1,y)*smoothstep(1.,.85,y); vF=.5+.5*abs(c);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vec3(cos(a)*r,.2+y*4.,sin(a)*r-.7),1.); }`}
          fragmentShader={`varying vec2 vU; varying float vF; uniform sampler2D uMap; ${COMMON} void main(){ vec3 t=texture2D(uMap,gl_FrontFacing?vU:vec2(1.-vU.x,vU.y)).rgb; gl_FragColor=vec4(t*vF*.62*vec3(1.,.86,.66),1.); ${OUTPUT} }`} />
      </instancedMesh>
      <mesh geometry={parts.ticks} position-y={0.128}><meshStandardMaterial color="#d79a50" metalness={1} roughness={0.28} /></mesh>
      <group ref={wheel} position-y={0.14}>
        <mesh position={[0, 0.01, -0.7]}><boxGeometry args={[0.035, 0.015, 1.3]} /><meshStandardMaterial color="#e0a557" metalness={1} roughness={0.25} /></mesh>
        <group position={[0, 0, -1.3]} rotation-y={Math.PI / 2}><primitive object={auto} /></group>
      </group>
      <mesh position={[0.3, 0.145, 0.25]} rotation-y={-0.9}><boxGeometry args={[0.05, 0.016, 0.85]} /><meshStandardMaterial color="#e0a557" metalness={1} roughness={0.25} /></mesh>

      <group position={[0, 0.14, 0]} scale={1.5}>
        <mesh geometry={parts.tea}><meshStandardMaterial color="#a8561c" roughness={0.35} emissive="#7a3208" emissiveIntensity={0.55} /></mesh>
        <mesh geometry={parts.cup} renderOrder={14}><meshPhysicalMaterial color="#ffe9c8" transparent opacity={0.28} roughness={0.06} metalness={0} side={THREE.DoubleSide} envMapIntensity={2.4} depthWrite={false} /></mesh>
        <mesh position-y={0.85} renderOrder={15}>
          <planeGeometry args={[0.42, 0.95]} />
          <shaderMaterial uniforms={{ uTime: time }} transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending}
            vertexShader={`varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
            fragmentShader={`varying vec2 vU; uniform float uTime; ${COMMON} void main(){ float x=vU.x-.5+(fbm(vec2(vU.y*2.5-uTime*.35,uTime*.1))-.47)*.6*vU.y; float s=smoothstep(.16,.0,abs(x))*fbm(vec2(vU.x*6.,vU.y*3.-uTime*.5)); gl_FragColor=vec4(IVORY*s*.34*smoothstep(0.,.15,vU.y)*smoothstep(1.,.4,vU.y),1.); ${OUTPUT} }`} />
        </mesh>
      </group>

      {Array.from({ length: LAMPS }, (_, i) => {
        const a = (i / LAMPS) * Math.PI * 2 + 0.52, x = Math.sin(a) * 1.72, z = Math.cos(a) * 1.72;
        return (
          <group key={i} position={[x, 0.12, z]}>
            <mesh position-y={0.42}><cylinderGeometry args={[0.012, 0.022, 0.84, 10]} /><meshStandardMaterial color="#2b1a10" metalness={0.9} roughness={0.35} /></mesh>
            <mesh ref={(m) => { bulbs.current[i] = m; }} position-y={0.89}><sphereGeometry args={[0.055, 20, 14]} /><meshBasicMaterial color="#1a0e07" /></mesh>
            <mesh ref={(m) => { pools.current[i] = m; }} position-y={0.016} rotation-x={-Math.PI / 2} renderOrder={11}>
              <circleGeometry args={[0.48, 40]} />
              <meshBasicMaterial map={poolMap()} color="#ffa948" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
        );
      })}

      {CLOCKS.map((c, i) => (
        <group key={i} ref={(g) => { floaters.current[i] = g; }} position={c.p} rotation={c.r} scale={c.s}>
          <mesh geometry={parts.clocks[i].rim}><meshStandardMaterial color="#c98c46" metalness={1} roughness={0.22} /></mesh>
          <mesh geometry={parts.clocks[i].face}>
            <shaderMaterial uniforms={{ uMap: { value: dial } }} side={THREE.DoubleSide}
              vertexShader={`varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
              fragmentShader={`varying vec2 vU; varying vec3 vN; uniform sampler2D uMap; ${COMMON} void main(){ vec2 p=(vU-.5)*2.; if(length(p)>.98) discard; vec3 t=texture2D(uMap,vU).rgb; float l=.26+.6*pow(abs(dot(normalize(vN),normalize(vec3(-.4,.55,.75)))),1.6); gl_FragColor=vec4(t*vec3(1.,.82,.58)*l,1.); ${OUTPUT} }`} />
          </mesh>
          {i === 1 && (
            <group position={[0, 0.13, 0.085]}>
              {[-0.17, 0.17].map((x) => <mesh key={x} position-x={x} scale={[1.15, 0.85, 0.35]}><sphereGeometry args={[0.125, 28, 18]} /><meshStandardMaterial color="#120906" metalness={0.9} roughness={0.08} /></mesh>)}
              <mesh position-y={0.045}><boxGeometry args={[0.62, 0.032, 0.04]} /><meshStandardMaterial color="#120906" metalness={0.8} roughness={0.2} /></mesh>
            </group>
          )}
          <group ref={(g) => { hands.current[i] = g; }} position-z={0.03}>
            <group><mesh position-y={c.sag ? 0.15 : 0.19}><boxGeometry args={[0.018, c.sag ? 0.28 : 0.38, 0.01]} /><meshBasicMaterial color="#1c0f08" /></mesh></group>
            <group><mesh position-y={0.11}><boxGeometry args={[0.032, 0.22, 0.01]} /><meshBasicMaterial color="#1c0f08" /></mesh></group>
          </group>
        </group>
      ))}
    </group>
  );
}

const LIT = new THREE.Color(2.1, 1.35, 0.62), UNLIT = new THREE.Color("#1a0e07");
let pool: THREE.Texture | undefined;
function poolMap() {
  if (pool) return pool;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "#fff"); r.addColorStop(1, "#000");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (pool = new THREE.CanvasTexture(c));
}
