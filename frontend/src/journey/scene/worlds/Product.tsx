import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FILTERS } from "@/data/worlds";
import { getWorlds, rig, useWorlds } from "../../state";
import { COMMON, OUTPUT } from "../glsl";

const COUNT = 500;

function drawScreen(g: CanvasRenderingContext2D, step: number) {
  const w = 540, h = 1120;
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#1f1109"); bg.addColorStop(1, "#090504");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e59335"; g.font = "italic 44px 'IM Fell English', Georgia, serif"; g.fillText("Shoppie", 50, 150);
  g.fillStyle = "#f4e8d3"; g.font = "430 196px 'Bodoni Moda Variable', Georgia, serif"; g.fillText(String(FILTERS[step].left), 42, 420);
  g.font = "36px 'Instrument Sans Variable', sans-serif"; g.fillStyle = "#b9a78e"; g.fillText("phones still standing", 50, 480);
  FILTERS.slice(1).forEach((f, i) => {
    const y = 610 + i * 104, on = i < step;
    g.strokeStyle = on ? "#e59335" : "rgba(189,154,99,.28)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(50, y + 62); g.lineTo(w - 50, y + 62); g.stroke();
    g.fillStyle = on ? "#f4e8d3" : "rgba(244,232,211,.32)"; g.fillText(f.label, 50, y + 36);
    if (on) { g.fillStyle = "#ffb964"; g.textAlign = "right"; g.fillText(`−${FILTERS[i].left - f.left}`, w - 50, y + 36); g.textAlign = "left"; }
  });
}

/** Five hundred phones in a theatre, one for each in SPECORA's catalogue. Filters make the unsuitable ones sit down. */
export default function Product() {
  const field = useRef<THREE.InstancedMesh>(null!);
  const hero = useRef<THREE.Group>(null!);
  const step = useWorlds().filters;
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uKeep: { value: COUNT } }), []);

  const { canvas, screen } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 540; canvas.height = 1120;
    const screen = new THREE.CanvasTexture(canvas);
    screen.colorSpace = THREE.SRGBColorSpace;
    screen.anisotropy = 8;
    return { canvas, screen };
  }, []);
  useEffect(() => { drawScreen(canvas.getContext("2d")!, step); screen.needsUpdate = true; }, [canvas, screen, step]);

  const geo = useMemo(() => {
    const g = new RoundedBoxGeometry(0.105, 0.215, 0.014, 2, 0.007);
    const rank = Array.from({ length: COUNT }, (_, i) => i);
    let seed = 5;
    for (let i = COUNT - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [rank[i], rank[j]] = [rank[j], rank[i]]; }
    g.setAttribute("aRank", new THREE.InstancedBufferAttribute(new Float32Array(rank), 1));
    return g;
  }, []);
  const body = useMemo(() => new RoundedBoxGeometry(0.78, 1.6, 0.075, 6, 0.036), []);

  useEffect(() => {
    const o = new THREE.Object3D();
    let i = 0;
    for (let row = 0; row < 10; row++) {
      const n = 41 + row * 2, r = 1.35 + row * 0.155;
      for (let k = 0; k < n && i < COUNT; k++, i++) {
        const a = (k / (n - 1) - 0.5) * 3.5;
        o.position.set(Math.sin(a) * r, 0.24 + row * 0.235, -Math.cos(a) * r * 0.95 + 0.25);
        o.rotation.set(-0.1, -a * 0.94, 0);
        o.updateMatrix();
        field.current.setMatrixAt(i, o.matrix);
      }
    }
    field.current.count = i;
    field.current.instanceMatrix.needsUpdate = true;
  }, []);
  useEffect(() => () => { geo.dispose(); body.dispose(); screen.dispose(); }, [geo, body, screen]);

  useFrame((_, dt) => {
    uniforms.uTime.value += Math.min(dt, 0.05);
    const want = FILTERS[getWorlds().filters].left;
    uniforms.uKeep.value += (want - uniforms.uKeep.value) * (1 - Math.exp(-dt * 3));
    const t = uniforms.uTime.value;
    hero.current.rotation.y = -0.2 + Math.sin(t * 0.4) * 0.1 + rig.pointer.x * 0.35 * rig.inside;
    hero.current.rotation.x = -0.04 - rig.pointer.y * 0.1 * rig.inside;
    hero.current.position.y = 1.5 + Math.sin(t * 0.7) * 0.03;
  });

  return (
    <group>
      <instancedMesh ref={field} args={[geo, undefined, COUNT]} frustumCulled={false}>
        <shaderMaterial uniforms={uniforms}
          vertexShader={`attribute float aRank; uniform float uKeep,uTime; varying vec3 vP,vN,vV; varying float vOn,vH,vD;
            void main(){ vOn=smoothstep(uKeep+6.,uKeep-6.,aRank); vH=fract(aRank*.618); vP=position; float a=(1.-vOn)*1.5; float c=cos(a),s=sin(a); vec3 p=position,n=normal; p.y+=.107; p.yz=mat2(c,s,-s,c)*p.yz; n.yz=mat2(c,s,-s,c)*n.yz; p.y-=.107; p.y+=vOn*.012*sin(uTime*1.3+aRank);
              vec4 w=modelViewMatrix*instanceMatrix*vec4(p,1.); vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*n); vV=-normalize(w.xyz); vD=-w.z; gl_Position=projectionMatrix*w; }`}
          fragmentShader={`varying vec3 vP,vN,vV; varying float vOn,vH,vD; uniform float uTime; ${COMMON}
            void main(){ vec3 N=normalize(vN); float fr=pow(1.-max(0.,dot(N,normalize(vV))),3.); vec3 c=studio(reflect(-normalize(vV),N))*.12+AMBER*fr*.06;
              vec2 q=abs(vP.xy)/vec2(.0525,.1075); float scr=step(.0065,vP.z)*step(q.x,.9)*step(q.y,.94);
              float g=vP.y/.215+.5; vec3 s=mix(EMBER*.35,mix(AMBER,FIRE,vH),g)*(.28+.5*vH); s*=.5+.5*smoothstep(.0,.9,g); c=mix(c,s*vOn+INK,scr);
              gl_FragColor=vec4(c*exp(-pow(vD*.05,2.)),1.); ${OUTPUT} }`} />
      </instancedMesh>
      <group ref={hero} position={[0, 1.5, 0.75]}>
        <mesh geometry={body}><meshStandardMaterial color="#2a1a10" metalness={0.95} roughness={0.24} /></mesh>
        <mesh position-z={0.0385}>
          <planeGeometry args={[0.72, 1.493]} />
          <meshBasicMaterial map={screen} color={[1.05, 1.05, 1.05]} />
        </mesh>
      </group>
      <mesh position={[0, 0.05, 0.75]}><cylinderGeometry args={[0.62, 0.7, 0.1, 64]} /><meshStandardMaterial color="#1b0f08" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 0.103, 0.75]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.55, 0.562, 80]} /><meshBasicMaterial color={[1.5, 0.85, 0.35]} /></mesh>
    </group>
  );
}
