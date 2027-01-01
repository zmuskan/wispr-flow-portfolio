import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { LISTING, REQUIREMENTS } from "@/data/worlds";
import type { Tier } from "@/lib/capabilities";
import { getWorlds } from "../../state";
import { COMMON, OUTPUT } from "../glsl";

const PAGE = { w: 1.5, h: 2.0 };
const ROW0 = 0.335, ROW = 0.083; // of the page height
const rowY = (i: number) => PAGE.h * (0.5 - ROW0 - ROW * i);

function pageTexture() {
  const c = document.createElement("canvas");
  c.width = 900; c.height = 1200;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f2e3c6"; g.fillRect(0, 0, 900, 1200);
  g.fillStyle = "#1c110a";
  g.font = "600 68px 'Bodoni Moda Variable', Georgia, serif";
  g.fillText(LISTING.title, 70, 165);
  g.font = "34px 'Instrument Sans Variable', sans-serif";
  g.fillText(LISTING.price, 70, 235);
  g.fillRect(70, 290, 760, 2);
  LISTING.lines.forEach((l, i) => {
    const y = 1200 * (ROW0 + ROW * i) + 12;
    const [a, b] = l.split(/\s{3,}/);
    g.fillText(a, 70, y);
    if (b) { g.fillText(b, 510, y); g.fillRect(70, y + 28, 760, 1); }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A listing held up to the light, in a storm of everything else the page could have said. */
export default function Knowledge({ tier }: { tier: Tier }) {
  const lampSrc = useGLTF("/models/lamp.glb").scene;
  const lamp = useMemo(() => {
    const l = lampSrc.clone(true);
    const box = new THREE.Box3().setFromObject(l), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const k = 1.75 / Math.max(size.x, size.y, size.z);
    l.scale.setScalar(k);
    l.position.copy(mid).multiplyScalar(-k);
    return l;
  }, [lampSrc]);
  const sheets = useRef<THREE.InstancedMesh>(null!);
  const mark = useRef<THREE.Mesh>(null!);
  const map = useMemo(pageTexture, []);
  const time = useMemo(() => ({ value: 0 }), []);
  const count = tier === "high" ? 340 : 130;

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.3, 0.4, 3, 4);
    const a = new Float32Array(count * 4);
    for (let i = 0; i < a.length; i++) a[i] = Math.random();
    g.setAttribute("aS", new THREE.InstancedBufferAttribute(a, 4));
    return g;
  }, [count]);

  const threads = useMemo(() => REQUIREMENTS.map((r, i) => {
    const a = new THREE.Vector3(-1.95, 2.35 - i * 0.34, 0.55);
    const b = r.line < 0 ? new THREE.Vector3(-0.98, 0.62, 0.95) : new THREE.Vector3(-PAGE.w / 2 + 0.08, 1.5 + rowY(r.line), 0.12);
    const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.35).add(new THREE.Vector3(0, 0.16, 0.3)), a.clone().lerp(b, 0.72).add(new THREE.Vector3(0, -0.1, 0.22)), b]);
    return {
      a, geometry: new THREE.TubeGeometry(curve, 60, 0.0065, 6),
      material: new THREE.ShaderMaterial({
        uniforms: { uTime: time, uOn: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `varying float vX; void main(){ vX=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying float vX; uniform float uTime,uOn; ${COMMON} void main(){ float p=smoothstep(.12,.0,abs(fract(vX-uTime*.35)-.5)); float end=${r.line < 0 ? "smoothstep(1.,.55,vX)*(.5+.5*step(.4,hash11(floor(vX*40.)+floor(uTime*5.))))" : "1."};
          gl_FragColor=vec4((AMBER*.14+uOn*(FIRE*.8+IVORY*p))*end,1.); ${OUTPUT} }`,
      }),
    };
  }), [time]);
  useEffect(() => () => { map.dispose(); geo.dispose(); threads.forEach((t) => { t.geometry.dispose(); t.material.dispose(); }); }, [map, geo, threads]);

  useFrame((_, dt) => {
    time.value += Math.min(dt, 0.05);
    const sel = getWorlds().requirement, k = 1 - Math.exp(-dt * 7);
    threads.forEach((t, i) => { const u = t.material.uniforms.uOn; u.value += ((i === sel ? 1 : 0) - u.value) * k; });
    const r = REQUIREMENTS[sel];
    const m = mark.current.material as THREE.MeshBasicMaterial;
    m.opacity += ((r.line < 0 ? 0 : 0.55) - m.opacity) * k;
    if (r.line >= 0) mark.current.position.y += (rowY(r.line) - mark.current.position.y) * k;
  });

  return (
    <group>
      <instancedMesh ref={sheets} args={[geo, undefined, count]} frustumCulled={false}>
        <shaderMaterial side={THREE.DoubleSide} uniforms={{ uTime: time }}
          vertexShader={`attribute vec4 aS; uniform float uTime; varying vec2 vU; varying float vK,vD;
            void main(){ vU=uv; float a=aS.x*6.283+uTime*.05*(1.3-aS.y), r=1.5+aS.y*1.55, y=aS.z*4.3-.3;
              float t=aS.w*6.283+uTime*.22; vec3 p=position; p.z+=sin(position.x*9.+t)*.02;
              float c=cos(t),s=sin(t); p.yz=mat2(c,s,-s,c)*p.yz; float c2=cos(a+aS.w*3.),s2=sin(a+aS.w*3.); p.xz=mat2(c2,s2,-s2,c2)*p.xz;
              vec3 o=vec3(cos(a)*r,y,sin(a)*r*.95-.75); vK=smoothstep(3.4,.6,length(o-vec3(0.,1.7,.2))); if(o.z>.5) p*=0.;
              vec4 mv=modelViewMatrix*vec4(o+p,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`}
          fragmentShader={`varying vec2 vU; varying float vK,vD; ${COMMON}
            void main(){ vec2 q=vU*vec2(1.,15.); float l=step(.35,fract(q.y))*step(fract(q.y),.62)*step(.12,vU.x)*step(vU.x,.45+.45*hash11(floor(q.y)+vK*9.))*step(.06,vU.y)*step(vU.y,.94);
              vec3 c=mix(EMBER*.18,vec3(.9,.58,.28),vK*vK)*.5*(1.-l*.7)*(gl_FrontFacing?1.:.55); gl_FragColor=vec4(c*exp(-pow(vD*.05,2.)),1.); ${OUTPUT} }`} />
      </instancedMesh>

      <group position={[0, 1.5, 0.1]} rotation-x={-0.06}>
        <mesh>
          <planeGeometry args={[PAGE.w, PAGE.h]} />
          <shaderMaterial side={THREE.DoubleSide} uniforms={{ uMap: { value: map } }}
            vertexShader={`varying vec2 vU; void main(){ vU=uv; vec3 p=position; p.z+=.05*pow(abs(uv.x-.5)*2.,2.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`}
            fragmentShader={`varying vec2 vU; uniform sampler2D uMap; ${COMMON} void main(){ vec3 t=texture2D(uMap,vU).rgb; float l=exp(-dot((vU-vec2(.55,.72))*vec2(1.1,1.5),(vU-vec2(.55,.72))*vec2(1.1,1.5))*1.7); gl_FragColor=vec4(t*(vec3(.11,.055,.022)+vec3(.85,.68,.45)*l),1.); ${OUTPUT} }`} />
        </mesh>
        <mesh ref={mark} position-z={0.05}>
          <planeGeometry args={[PAGE.w * 0.9, 0.125]} />
          <meshBasicMaterial color="#ff9a2e" transparent opacity={0} blending={THREE.MultiplyBlending} premultipliedAlpha depthWrite={false} />
        </mesh>
      </group>
      <group position={[0.95, 2.55, 0.45]} rotation={[0, -0.5, 0]}><primitive object={lamp} /></group>

      {threads.map((t, i) => (
        <group key={i}>
          <mesh geometry={t.geometry} material={t.material} renderOrder={12} />
          <mesh position={t.a}><sphereGeometry args={[0.026, 16, 12]} /><meshBasicMaterial color={[1.5, 0.85, 0.35]} /></mesh>
        </group>
      ))}
    </group>
  );
}
