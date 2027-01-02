import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FILTERS } from "@/data/worlds";
import { getWorlds, rig, useWorlds } from "../../state";
import { COMMON, OUTPUT } from "../glsl";

const COUNT = 500;

const SANS = "'DM Sans Variable', 'DM Sans', 'Instrument Sans Variable', sans-serif";
const INK = "#2a170c", CLAY = "#9c5226";

function tile(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.fillStyle = CLAY; g.beginPath(); g.roundRect(x, y, s, s, s * 0.25); g.fill();
  g.fillStyle = "#fff4e2"; g.font = `800 ${s * 0.6}px ${SANS}`; g.textAlign = "center"; g.fillText("S", x + s / 2, y + s * 0.71); g.textAlign = "left";
}
function paper(g: CanvasRenderingContext2D) {
  const bg = g.createLinearGradient(0, 0, 0, 1120);
  bg.addColorStop(0, "#fff3e0"); bg.addColorStop(1, "#edcfa6");
  g.fillStyle = bg; g.fillRect(0, 0, 540, 1120);
  tile(g, 44, 74, 58); g.fillStyle = INK; g.font = `700 36px ${SANS}`; g.fillText("Specora", 120, 116);
}

/** The middle phone counts who is left. */
function drawScreen(g: CanvasRenderingContext2D, step: number) {
  const w = 540;
  paper(g);
  g.fillStyle = INK; g.font = "500 210px 'Bodoni Moda Variable', Georgia, serif"; g.fillText(String(FILTERS[step].left), 36, 390);
  g.font = `34px ${SANS}`; g.fillStyle = "#6b452b"; g.fillText("phones still standing", 46, 452);
  FILTERS.slice(1).forEach((f, i) => {
    const y = 540 + i * 126, on = i < step;
    g.fillStyle = on ? CLAY : "rgba(120,66,30,.12)"; g.beginPath(); g.roundRect(44, y, w - 88, 98, 24); g.fill();
    g.fillStyle = on ? "#fff4e2" : "#6b452b"; g.font = `600 36px ${SANS}`; g.fillText(f.label, 76, y + 62);
    g.textAlign = "right"; g.fillText(on ? `−${FILTERS[i].left - f.left}` : "+", w - 76, y + 62); g.textAlign = "left";
  });
}

/** The side phone shows the kind of sentence Shoppie is given, from SPECORA's own example. */
function drawChat(g: CanvasRenderingContext2D) {
  paper(g);
  const bubble = (text: string[], y: number, mine: boolean) => {
    const h = 44 + text.length * 46;
    g.fillStyle = mine ? CLAY : "#fffaf0"; g.beginPath(); g.roundRect(mine ? 110 : 44, y, 386, h, 30); g.fill();
    g.fillStyle = mine ? "#fff4e2" : INK; g.font = `500 34px ${SANS}`;
    text.forEach((t, i) => g.fillText(t, (mine ? 110 : 44) + 30, y + 56 + i * 46));
    return y + h + 30;
  };
  let y = bubble(["5G under ₹25,000", "with 8 GB RAM"], 220, true);
  y = bubble(["Price, memory, 5G.", "Filtering first,", "ranking after."], y, false);
  y = bubble(["Good battery too"], y, true);
  bubble(["That one I rank.", "The rest are rules."], y, false);
}

/** Five hundred phones in a theatre, one for each in SPECORA's catalogue. Filters make the unsuitable ones sit down. */
export default function Product() {
  const field = useRef<THREE.InstancedMesh>(null!);
  const hero = useRef<THREE.Group>(null!);
  const step = useWorlds().filters;
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uKeep: { value: COUNT } }), []);

  const [count, chat] = useMemo(() => [0, 1].map(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 540; canvas.height = 1120;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return { g: canvas.getContext("2d")!, map };
  }), []);
  useEffect(() => {
    const draw = () => { drawScreen(count.g, step); drawChat(chat.g); count.map.needsUpdate = true; chat.map.needsUpdate = true; };
    draw();
    document.fonts.load("700 36px 'DM Sans Variable'").then(draw, () => undefined);
  }, [count, chat, step]);

  const geo = useMemo(() => {
    const g = new RoundedBoxGeometry(0.105, 0.215, 0.014, 2, 0.007);
    const rank = Array.from({ length: COUNT }, (_, i) => i);
    let seed = 5;
    for (let i = COUNT - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [rank[i], rank[j]] = [rank[j], rank[i]]; }
    g.setAttribute("aRank", new THREE.InstancedBufferAttribute(new Float32Array(rank), 1));
    return g;
  }, []);
  const body = useMemo(() => new RoundedBoxGeometry(0.78, 1.6, 0.075, 6, 0.036), []);
  const lens = useMemo(() => new THREE.CylinderGeometry(0.085, 0.085, 0.03, 40).rotateX(Math.PI / 2), []);
  const turn = useRef<THREE.Group>(null!);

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
  useEffect(() => () => { geo.dispose(); body.dispose(); lens.dispose(); count.map.dispose(); chat.map.dispose(); }, [geo, body, lens, count, chat]);

  useFrame((_, dt) => {
    uniforms.uTime.value += Math.min(dt, 0.05);
    const want = FILTERS[getWorlds().filters].left;
    uniforms.uKeep.value += (want - uniforms.uKeep.value) * (1 - Math.exp(-dt * 3));
    const t = uniforms.uTime.value;
    hero.current.rotation.y = -0.2 + Math.sin(t * 0.4) * 0.1 + rig.pointer.x * 0.35 * rig.inside;
    hero.current.rotation.x = -0.04 - rig.pointer.y * 0.1 * rig.inside;
    turn.current.rotation.y = Math.PI + 0.55 + Math.sin(t * 0.33) * 0.18;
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
            void main(){ vec3 N=normalize(vN); float fr=pow(1.-max(0.,dot(N,normalize(vV))),3.); vec3 c=studio(reflect(-normalize(vV),N))*.22+CHAMP*fr*.12+COPPER*.04;
              vec2 q=abs(vP.xy)/vec2(.0525,.1075); float scr=step(.0065,vP.z)*step(q.x,.9)*step(q.y,.94);
              float g=vP.y/.215+.5; vec3 s=mix(mix(COPPER,AMBER,vH)*.5,mix(FIRE,IVORY,vH),g)*(.3+.55*vH); s*=.5+.5*smoothstep(.0,.9,g); c=mix(c,s*vOn+INK,scr);
              gl_FragColor=vec4(c*exp(-pow(vD*.05,2.)),1.); ${OUTPUT} }`} />
      </instancedMesh>
      <group ref={hero} position={[0, 1.5, 0.75]}>
        <mesh geometry={body}><meshStandardMaterial color="#c98a54" metalness={1} roughness={0.2} /></mesh>
        <mesh position-z={0.0385}><planeGeometry args={[0.72, 1.493]} /><meshBasicMaterial map={count.map} color={[0.95, 0.9, 0.82]} /></mesh>
      </group>
      <group position={[1.02, 0.98, 0.95]} rotation={[-0.05, -0.5, 0]} scale={0.7}>
        <mesh geometry={body}><meshStandardMaterial color="#7a4526" metalness={1} roughness={0.25} /></mesh>
        <mesh position-z={0.0385}><planeGeometry args={[0.72, 1.493]} /><meshBasicMaterial map={chat.map} color={[0.85, 0.79, 0.7]} /></mesh>
      </group>
      <group ref={turn} position={[-1.0, 0.94, 1.0]} scale={0.66}>
        <mesh geometry={body}><meshStandardMaterial color="#f0d9b4" metalness={0.85} roughness={0.28} /></mesh>
        {[[-0.19, 0.58], [-0.19, 0.34], [0.03, 0.46]].map(([x, y]) => (
          <mesh key={`${x}${y}`} geometry={lens} position={[-x, y, -0.045]}><meshStandardMaterial color="#2b170c" metalness={1} roughness={0.12} /></mesh>
        ))}
      </group>
      {([[0, 0.75, 0.62, 0.34], [1.02, 0.95, 0.42, 0.22], [-1.0, 1.0, 0.42, 0.22]] as const).map(([x, z, r, h]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh position-y={h / 2}><cylinderGeometry args={[r, r * 1.03, h, 64]} /><meshStandardMaterial color="#d9b88c" roughness={0.55} metalness={0.1} /></mesh>
          <mesh position-y={h + 0.003} rotation-x={-Math.PI / 2}><ringGeometry args={[r * 0.9, r * 0.92, 80]} /><meshBasicMaterial color={[1.1, 0.68, 0.34]} /></mesh>
        </group>
      ))}
    </group>
  );
}
