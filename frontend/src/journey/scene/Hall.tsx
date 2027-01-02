import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { lazy, startTransition, Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Slug } from "@/data/projects";
import type { Tier } from "@/lib/capabilities";
import { ALCOVE, HALL, STOPS, worldOrigin } from "../layout";
import { actions, getUI, rig } from "../state";
import { COMMON, OUTPUT } from "./glsl";
import { BladeSign, HangingSign } from "./Signs";

const WORLDS = {
  nivaas: lazy(() => import("./worlds/City")),
  ansme: lazy(() => import("./worlds/Knowledge")),
  specora: lazy(() => import("./worlds/Product")),
  "kal-kar": lazy(() => import("./worlds/Unexpected")),
};
const PROJECT_STOPS = STOPS.filter((s) => s.side !== 0);
const GATES = [-15.5, -20.2, -32.5, -45.5, -58.5, -70.5, -73.5];
const OPEN_H = 3.7;
/** Key and fill light for each world: colour, strength. */
const LIGHTS: Record<string, [string, number, string, number]> = {
  nivaas: ["#ffb060", 9, "#d9703a", 5],
  ansme: ["#ffe0b0", 11, "#ff8a34", 4],
  specora: ["#ffe3bd", 17, "#ffc07a", 9],
  "kal-kar": ["#ffc27a", 13, "#e2602a", 8],
};

const worldVertex = /* glsl */ `
  varying vec3 vW,vN; varying vec2 vU;
  void main(){
    vec4 p=vec4(position,1.); vec3 n=normal;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
    #endif
    vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vU=uv;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;
const FOG = /* glsl */ `
  uniform float uWake;
  float fogK(){ float d=length(vW-cameraPosition)*.052; return exp(-d*d)*uWake; }
  /* Everything in the hall exists twice, once the right way up and once under the floor. */
  float sunk(){ return vW.y<${HALL.floor.toFixed(2)} ? .5 : 1.; }
  float up(){ return abs(vW.y-(${HALL.floor.toFixed(2)})); }
`;
const gateGlow = /* glsl */ `
  float gates(float z){ float g=0.; ${GATES.map((g) => `g+=exp(-pow((z-(${g.toFixed(1)}))*.62,2.));`).join("")} return g; }
`;

/** The hall stays dark until the mind has opened far enough to see it. */
const wake = { value: 0 };

/** Places a list of boxes or cylinders, and their reflections, in one draw call. */
function Repeat({ geometry, material, items }: { geometry: THREE.BufferGeometry; material: THREE.Material; items: { p: [number, number, number]; s?: [number, number, number]; r?: number }[] }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.rotation.set(0, it.r ?? 0, 0);
      o.scale.set(...(it.s ?? [1, 1, 1]));
      o.position.set(...it.p);
      o.updateMatrix();
      ref.current.setMatrixAt(i * 2, o.matrix);
      o.position.y = 2 * HALL.floor - it.p[1];
      o.scale.y *= -1;
      o.updateMatrix();
      ref.current.setMatrixAt(i * 2 + 1, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length * 2]} frustumCulled={false} />;
}

function Dust({ count }: { count: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null!);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry(), a = new Float32Array(count * 3);
    for (let i = 0; i < a.length; i++) a[i] = Math.random();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, [count]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uEye: { value: new THREE.Vector3() }, uOn: { value: 0 } }), []);
  useFrame(({ camera }, dt) => {
    uniforms.uTime.value += Math.min(dt, 0.05);
    uniforms.uEye.value.copy(camera.position);
    uniforms.uOn.value = rig.arrive;
  });
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={40}>
      <shaderMaterial ref={mat} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`uniform float uTime; uniform vec3 uEye; varying float vA; void main(){ vec3 b=vec3(9.,5.,12.);
          vec3 p=position*b+vec3(sin(uTime*.11+position.y*40.)*.35,uTime*.045*(.4+position.x),cos(uTime*.09+position.x*40.)*.3);
          p=mod(p-uEye,b)-b*.5; vec4 mv=viewMatrix*vec4(p+uEye,1.); float d=-mv.z; gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(9.*(.35+position.z)/max(d,.3),1.,7.); vA=smoothstep(.2,1.2,d)*smoothstep(6.,2.5,d)*(.3+.7*sin(uTime*.8+position.x*90.)*.5+.35); }`}
        fragmentShader={`uniform float uOn; varying float vA; ${COMMON} void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(FIRE*.34*smoothstep(.5,.0,r)*vA*uOn,1.); ${OUTPUT} }`} />
    </points>
  );
}

/** Photographs from my own life, lit from behind like slides left on a lamp. */
function Memories() {
  const files = ["bracelet", "candles1", "iedc", "candles2"].map((f) => `/media/life/${f}.webp`);
  const maps = useLoader(THREE.TextureLoader, files);
  const items = PROJECT_STOPS.map((s, i) => {
    const img = maps[i].image as HTMLImageElement, k = img.width / img.height;
    const h = k > 1.4 ? 1.35 : 2.25;
    return { map: maps[i], w: h * k, h, x: -s.side * (HALL.half + 0.22), z: s.z - 1.1, ry: s.side * (Math.PI / 2) };
  });
  return (
    <>
      {items.map((m, i) => [1, -1].map((v) => (
        <mesh key={`${i}${v}`} position={[m.x, v === 1 ? 0.35 : 2 * HALL.floor - 0.35, m.z]} rotation-y={m.ry} scale={[1, v, 1]}>
          <planeGeometry args={[m.w, m.h]} />
          <shaderMaterial side={THREE.DoubleSide} uniforms={{ uMap: { value: m.map }, uWake: wake }} vertexShader={worldVertex}
            fragmentShader={`varying vec3 vW,vN; varying vec2 vU; uniform sampler2D uMap; ${COMMON} ${FOG}
              void main(){ vec3 t=texture2D(uMap,vU).rgb; float l=dot(t,vec3(.3,.55,.15));
                vec3 c=mix(EMBER*.35,mix(AMBER,IVORY,l),smoothstep(.0,.8,l))*(.05+l*1.15);
                vec2 e=abs(vU-.5)*2.; c*=smoothstep(1.,.9,e.x)*smoothstep(1.,.9,e.y); c*=.8*sunk()*fogK();
                gl_FragColor=vec4(c,1.); ${OUTPUT} }`} />
        </mesh>
      )))}
    </>
  );
}

/** Compiles a world's shaders while it is still out of sight, so arriving never means waiting. */
function Warm({ of }: { of: React.RefObject<THREE.Group> }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const g = of.current, was = g.visible;
    g.visible = true;
    const done = gl.compileAsync(g, camera, scene);
    g.visible = was;
    done.catch(() => undefined);
  }, [of, gl, scene, camera]);
  return null;
}

function WorldSlot({ stop, tier }: { stop: (typeof STOPS)[number]; tier: Tier }) {
  const [mounted, setMounted] = useState(false);
  const g = useRef<THREE.Group>(null!);
  const World = WORLDS[stop.id as Slug];
  // Strong machines furnish the rooms one by one while the visitor is still looking at the portrait.
  useEffect(() => {
    if (tier !== "high") return;
    const t = window.setTimeout(() => startTransition(() => setMounted(true)), 1500 + PROJECT_STOPS.indexOf(stop) * 900);
    return () => window.clearTimeout(t);
  }, [tier, stop]);
  useFrame(() => {
    const d = rig.z - stop.z;
    if (!mounted && rig.split > 0.02 && d < 36) startTransition(() => setMounted(true));
    g.current.visible = d < 17 && d > -4;
  });
  return (
    <group ref={g} position={worldOrigin(stop)} rotation-y={-stop.side * (Math.PI / 2)}>
      {mounted && <Suspense fallback={null}><World tier={tier} /><Warm of={g} /></Suspense>}
      {mounted && <Suspense fallback={null}><HangingSign slug={stop.id as Slug} /></Suspense>}
      {/* The doorway itself is a door: clicking anywhere in the room walks you in. */}
      <mesh position={[0, 1.85, 2.6]} onClick={() => { if (rig.inside === 0 && Math.abs(rig.z - 2.2 - stop.z) < 2.6) actions.enter(stop.id as Slug); }}
        onPointerMove={() => { if (!getUI().world && Math.abs(rig.z - 2.2 - stop.z) < 2.6) document.body.style.cursor = "pointer"; else if (getUI().world !== "nivaas") document.body.style.cursor = ""; }}
        onPointerOut={() => { document.body.style.cursor = ""; }}>
        <planeGeometry args={[ALCOVE.halfWidth * 2, 3.7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/** Fetches every world once the visitor is settled in, so none of them is late. */
const fetchWorlds = () => { import("./worlds/City"); import("./worlds/Knowledge"); import("./worlds/Product"); import("./worlds/Unexpected"); };

export default function Hall({ tier }: { tier: Tier }) {
  const root = useRef<THREE.Group>(null!);
  const rooms = useRef<(THREE.Mesh | null)[]>([]);
  const lights = useRef<THREE.Group>(null!);
  const time = useMemo(() => ({ value: 0 }), []);
  useEffect(() => { const t = window.setTimeout(fetchWorlds, 1200); return () => window.clearTimeout(t); }, []);

  const plan = useMemo(() => {
    const isOpen = (z: number, side: number) => PROJECT_STOPS.some((s) => s.side === side && Math.abs(z - s.z) < ALCOVE.halfWidth + 0.35);
    const columns: { p: [number, number, number] }[] = [];
    const beams: { p: [number, number, number]; s: [number, number, number] }[] = [];
    for (let z = -16.6; z > HALL.end; z -= 2.05) {
      for (const side of [-1, 1]) if (!isOpen(z, side)) columns.push({ p: [side * HALL.half, HALL.floor + HALL.height / 2, z] });
      beams.push({ p: [0, HALL.floor + HALL.height, z], s: [HALL.half * 2 + 0.9, 0.16, 0.2] });
    }
    for (const side of [-1, 1]) beams.push({ p: [side * HALL.half, HALL.floor + HALL.height - 0.18, (HALL.start + HALL.end) / 2], s: [0.2, 0.2, HALL.start - HALL.end] });

    const bars: { p: [number, number, number]; s: [number, number, number] }[] = [];
    const t = 0.055;
    for (const z of GATES) {
      const w = 4.5, h = 3.9;
      bars.push({ p: [0, HALL.floor + h, z], s: [w + t, t, t] });
      for (const sx of [-1, 1]) bars.push({ p: [(sx * w) / 2, HALL.floor + h / 2, z], s: [t, h, t] });
    }
    for (const s of PROJECT_STOPS) {
      const x = s.side * (HALL.half + 0.12);
      bars.push({ p: [x, HALL.floor + OPEN_H, s.z], s: [t, t, ALCOVE.halfWidth * 2 + t] });
      for (const sz of [-1, 1]) bars.push({ p: [x, HALL.floor + OPEN_H / 2, s.z + sz * ALCOVE.halfWidth], s: [t, OPEN_H, t] });
    }

    // wall runs between the openings
    const walls: { p: [number, number, number]; s: [number, number, number] }[] = [];
    for (const side of [-1, 1]) {
      const x = side * (HALL.half + 0.3);
      let z0 = HALL.start + 0.5;
      const cut = PROJECT_STOPS.filter((s) => s.side === side);
      for (const s of [...cut, null]) {
        const z1 = s ? s.z + ALCOVE.halfWidth : HALL.end;
        walls.push({ p: [x, HALL.floor + HALL.height / 2, (z0 + z1) / 2], s: [0.05, HALL.height, z0 - z1] });
        if (s) {
          walls.push({ p: [x, HALL.floor + (HALL.height + OPEN_H) / 2, s.z], s: [0.05, HALL.height - OPEN_H, ALCOVE.halfWidth * 2] });
          z0 = s.z - ALCOVE.halfWidth;
        }
      }
    }
    const lanterns: { p: [number, number, number]; s: [number, number, number] }[] = [];
    const cords: { p: [number, number, number]; s: [number, number, number] }[] = [];
    let seed = 17;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const top = HALL.floor + HALL.height;
    for (let z = -17.4; z > HALL.end + 4; z -= 1.55) {
      const side = rnd() < 0.5 ? -1 : 1, r = 0.1 + rnd() * rnd() * 0.2, x = side * (1.25 + rnd() * 1.25), y = top - 0.55 - rnd() * 1.15;
      lanterns.push({ p: [x, y, z], s: [r, r * (0.8 + rnd() * 0.5), r] });
      cords.push({ p: [x, (y + top) / 2, z], s: [0.006, top - y, 0.006] });
    }
    return { columns, beams, bars, walls, lanterns, cords };
  }, []);

  const kit = useMemo(() => {
    const mk = (fragment: string, extra: THREE.ShaderMaterialParameters = {}) =>
      new THREE.ShaderMaterial({ uniforms: { uTime: time, uWake: wake }, side: THREE.DoubleSide, vertexShader: worldVertex, fragmentShader: `varying vec3 vW,vN; varying vec2 vU; uniform float uTime; ${COMMON} ${FOG} ${gateGlow} ${fragment}`, ...extra });
    return {
      box: new THREE.BoxGeometry(1, 1, 1),
      ball: new THREE.SphereGeometry(1, 20, 14),
      pole: new THREE.CylinderGeometry(0.15, 0.17, HALL.height, 18, 1, true),
      // A lamp at the foot of every column, and whatever the gates throw at it.
      wood: mk(`void main(){ float h=up(); vec3 N=normalize(vN);
        float grain=.72+.5*vnoise(vec2(atan(N.x,N.z)*9.,vW.y*.7+vW.z*3.));
        float foot=exp(-h*.95)*(.75+.25*max(0.,dot(N,normalize(vec3(-sign(vW.x),0.,.5)))));
        float side=pow(max(0.,dot(N,vec3(-sign(vW.x),0.,0.))),2.);
        vec3 c=mix(AMBER,CHAMP,foot*.8)*foot*.66*grain + AMBER*gates(vW.z)*side*.055*grain + vec3(.008,.004,.002);
        gl_FragColor=vec4(c*fogK()*sunk(),1.); ${OUTPUT} }`),
      beam: mk(`void main(){ float g=gates(vW.z); vec3 c=AMBER*(.012+.05*g)*(vN.y<-.5?1.3:.5); gl_FragColor=vec4(c*fogK()*sunk(),1.); ${OUTPUT} }`),
      wall: mk(`void main(){ float h=up(); float s=abs(fract(vW.z*3.1)-.5)*2.; float slat=smoothstep(.1,.22,s)*(.7+.3*hash11(floor(vW.z*3.1+.5)));
        float pool=exp(-h*1.25)*(.35+.65*pow(abs(cos((vW.z+16.6)*3.14159/2.05)),6.));
        vec3 base=AMBER; float g=slat, sheen=.0;
        /* The hall changes its clothes as you go: slats, brass lattice, pale fluting, then clay tiles. */
        if(vW.z<-32.5&&vW.z>-45.5){ vec2 q=vec2(vW.z*1.15,h*1.15); vec2 d=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5); float l=smoothstep(.035,.012,min(d.x,d.y)); g=.55+.2*hash21(floor(vec2(q.x+q.y,q.x-q.y))); sheen=l; base=mix(COPPER*1.5,AMBER,.4); }
        else if(vW.z<=-45.5&&vW.z>-58.5){ float f=fract(vW.z*2.6); g=.35+.75*sin(f*3.14159); base=CHAMP*1.25; }
        else if(vW.z<=-58.5){ vec2 q=vec2(vW.z*1.5,h*1.5); vec2 t=floor(q); vec2 f=fract(q)-.5; float odd=mod(t.x+t.y,2.); float pet=smoothstep(.02,-.02,length(abs(f)-vec2(.5))-.5); g=mix(.45,1.,abs(odd-pet)); base=mix(COPPER*1.6,CHAMP,abs(odd-pet)*.75); }
        vec3 c=base*pool*.24*g + mix(EMBER,AMBER,.3)*gates(vW.z)*.13*exp(-h*.3)*g + base*.011*g + CHAMP*sheen*(pool*.5+gates(vW.z)*.12+.02);
        gl_FragColor=vec4(c*fogK()*sunk(),1.); ${OUTPUT} }`),
      lit: mk(`void main(){ float flick=.94+.06*sin(uTime*2.3+vW.z)*sin(uTime*5.1+vW.z*3.); gl_FragColor=vec4(mix(AMBER,FIRE,.35)*1.12*flick*mix(.6,1.,fogK())*sunk()*(.25+.75*fogK()),1.); ${OUTPUT} }`),
      // Dark water. Mostly transparent, so the upside-down hall shows through it.
      floor: mk(`void main(){ vec3 V=normalize(cameraPosition-vW); float f=pow(1.-abs(V.y),3.);
        float w=fbm(vW.xz*vec2(2.2,.9)+uTime*.05); float planks=smoothstep(.0,.03,abs(fract(vW.x*1.6)-.5));
        float inHall=smoothstep(3.4,2.6,abs(vW.x));
        vec3 c=AMBER*gates(vW.z)*.035*inHall*w + EMBER*.012*w;
        float a=mix(.93,.62,f)*(.88+.2*w); a=mix(1.,a,planks*.5+.5);
        gl_FragColor=vec4(c*fogK(),a*smoothstep(11.8,8.,abs(vW.x))); ${OUTPUT} }`, { transparent: true, depthWrite: false }),
      // The rooms the worlds stand in. Each back wall belongs to its project.
      rooms: [
        // NIVAAS: the sun and arch from its logo, over a far skyline
        `vec2 q=vec2(lat,h); float sky=smoothstep(.2,4.4,h); c=mix(mix(AMBER,CHAMP,.25)*.3,COPPER*.1,smoothstep(0.,.62,sky)); c=mix(c,vec3(.02,.008,.004),smoothstep(.5,1.,sky));
         float cl=fbm(vec2(lat*.7+uTime*.01,h*2.6)); c*=.72+.6*cl;
         float arch=smoothstep(.02,-.02,(q.y>2.1?length(q-vec2(-.55,2.1))-1.45:abs(q.x+.55)-1.45)); c+=CHAMP*arch*.055;
         float sun=length(q-vec2(-.15,2.75)); c=mix(c,mix(FIRE,CHAMP,.6)*.95,smoothstep(.34,.325,sun)); c+=AMBER*exp(-sun*1.7)*.2;
         for(int k=0;k<2;k++){ float K=float(k), w=4.6-K*1.5; float b=floor(lat*w+K*3.); float tower=(k==0?1.05:.5)+.7*hash11(b+3.+K*19.)+.45*step(.82,hash11(b*1.7+K)); vec2 f2=vec2(fract(lat*w+K*3.)*5.,h*17.); float sil=step(h,tower)*step(.3,f2.x); vec2 wf=fract(f2); float win=step(.35,wf.x)*step(.4,wf.y)*step(.74,hash21(vec2(b*7.+floor(f2.x),floor(f2.y)+K*31.))); c=mix(c,mix(COPPER*.13,vec3(.022,.009,.004),K)+FIRE*(.2+.25*K)*win,sil); }`,
        // ANSME: a card catalogue, with a few drawers that have something to say
        `vec2 q=vec2(lat*2.1,h*3.1), id=floor(q), f=fract(q); float e=min(min(f.x,1.-f.x)*.5,min(f.y,1.-f.y)*.33); float on=step(.86,hash21(id+floor(uTime*.12+hash21(id)*6.)*3.)); float body=smoothstep(.012,.035,e);
         c=mix(vec3(.006,.003,.0015),mix(COPPER*.2,AMBER*.13,hash21(id+9.))*(.5+.5*exp(-h*.3)),body); c+=mix(AMBER,CHAMP,.5)*on*body*.34*smoothstep(1.,.2,f.y);
         float lab=step(abs(f.x-.5),.2)*step(abs(f.y-.66),.1); c=mix(c,CHAMP*(.12+.5*on),lab); float pull=smoothstep(.055,.03,length((f-vec2(.5,.33))*vec2(.5,.33)*2.)); c+=FIRE*pull*.16;
         c*=.45+.75*exp(-pow(lat*.35,2.)-pow((h-2.)*.4,2.));`,
        // SPECORA: a pale gallery with lit niches, the brightest room in the house
        `c=mix(CHAMP*.2,CHAMP*.07,smoothstep(0.,4.5,h)); float n=abs(mod(lat+1.1,2.2)-1.1); float a=(h>2.5?length(vec2(n,h-2.5)):n)-.78; float niche=smoothstep(.015,-.015,a); c=mix(c,mix(CHAMP*.85,COPPER*.55,smoothstep(.2,3.4,h)),niche); c+=CHAMP*smoothstep(.05,.0,abs(a))*.55; c*=.9+.14*fbm(vec2(lat*3.,h*3.));`,
        // KAL-KAR: a matchbox-label sunburst that will not sit still
        `vec2 q=vec2(lat,h-1.5); float an=atan(q.y,q.x)+uTime*.05, r=length(q); float ray=smoothstep(-.06,.06,sin(an*14.)); c=mix(vec3(.3,.075,.022),mix(AMBER,CHAMP,.4)*.42,ray)*(.5+.5*smoothstep(3.6,.4,r)); float ring=smoothstep(.03,.0,abs(r-1.95)); float dots=smoothstep(.055,.035,length(vec2((fract(an*7.64)-.5)*.27*r*.5,r-2.2))); c+=CHAMP*(ring*.4+dots*.4);`,
      ].map((wall) => mk(`uniform float uZ; void main(){ float h=up(); float lat=(vW.z-uZ)*sign(vW.x); float n=fbm(vW.zy*.9+vW.x*.3); vec3 c=vec3(0.);
          if(abs(vN.x)>.5){ ${wall} }
          else { c=mix(COPPER,AMBER,.3)*exp(-h*.55)*(.35+n)*.14; }
          gl_FragColor=vec4(c*fogK(),1.); ${OUTPUT} }`, { side: THREE.BackSide })),
      // Light standing in a doorway.
      veil: mk(`void main(){ vec2 p=vU-.5; float n=fbm(vU*3.+uTime*.04); float a=exp(-vU.y*1.6)*smoothstep(0.,.14,vU.y)*smoothstep(.5,.2,abs(p.x))*.16*(.4+n); float d=length(vW-cameraPosition); gl_FragColor=vec4(AMBER*a*fogK()*smoothstep(.5,3.,d),1.); ${OUTPUT} }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      // Paper lanterns.
      lantern: mk(`void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); float f=abs(dot(N,V)); float rib=.82+.18*smoothstep(.0,.35,abs(fract(vU.y*9.)-.5));
        float id=hash11(floor(vW.z*1.3)+floor(vW.x*3.)); vec3 c=mix(AMBER*.55,mix(FIRE,CHAMP,id)*1.05,pow(f,1.4))*rib*(.86+.14*sin(uTime*1.3+id*40.)); gl_FragColor=vec4(c*mix(.25,1.,fogK())*sunk()*uWake,1.); ${OUTPUT} }`),
      out: mk(`void main(){ vec2 p=(vU-.5)*2.; float r=length(p*vec2(1.,.8)); vec3 c=mix(vec3(.93,.78,.57),AMBER*.8,smoothstep(.15,1.05,r)); gl_FragColor=vec4(c*mix(.55,1.,fogK()),1.); ${OUTPUT} }`),
    };
  }, [time]);
  useEffect(() => { kit.rooms.forEach((m, i) => { m.uniforms.uZ = { value: PROJECT_STOPS[i].z }; }); }, [kit]);
  useEffect(() => () => Object.values(kit).flat().forEach((k) => k.dispose()), [kit]);

  useFrame((_, dt) => {
    time.value += Math.min(dt, 0.05);
    wake.value = THREE.MathUtils.smoothstep(rig.split, 0.6, 0.95);
    root.current.visible = wake.value > 0;
    // Two real lights, carried to whichever world is nearest. A fixed count means no recompiles.
    rooms.current.forEach((m) => { if (m) m.visible = rig.z < HALL.start + 2; }); // no peeking round the outside
    let best = PROJECT_STOPS[0];
    for (const s of PROJECT_STOPS) if (Math.abs(rig.z - 2 - s.z) < Math.abs(rig.z - 2 - best.z)) best = s;
    lights.current.position.set(...worldOrigin(best));
    lights.current.rotation.y = -best.side * (Math.PI / 2);
    const [c1, i1, c2, i2] = LIGHTS[best.id], [key, fill] = lights.current.children as THREE.PointLight[];
    key.color.set(c1); key.intensity = i1; fill.color.set(c2); fill.intensity = i2;
  });

  const mid = (HALL.start + HALL.end) / 2, len = HALL.start - HALL.end;
  return (
    <>
      <Dust count={tier === "high" ? 520 : 220} />
      <Environment resolution={64} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={["#080403"]} />
        <Lightformer form="rect" intensity={5} color="#ffe2b8" position={[-3, 3, 3]} scale={[2, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4} color="#ff9a3c" position={[4, 0.5, 1]} scale={[0.5, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#c4581a" position={[0, -3, 0]} scale={[6, 6, 1]} target={[0, 0, 0]} />
      </Environment>
      <group ref={lights}>
        <pointLight position={[-1.1, 2.7, 1.3]} intensity={9} color="#ffb869" distance={7} decay={2} />
        <pointLight position={[1.6, 1.1, -1.2]} intensity={4} color="#ff8a34" distance={6} decay={2} />
      </group>

      <group ref={root} visible={false}>
        <Repeat geometry={kit.pole} material={kit.wood} items={plan.columns} />
        <Repeat geometry={kit.box} material={kit.beam} items={plan.beams} />
        <Repeat geometry={kit.box} material={kit.wall} items={plan.walls} />
        <Repeat geometry={kit.box} material={kit.lit} items={plan.bars} />
        <Repeat geometry={kit.ball} material={kit.lantern} items={plan.lanterns} />
        <Repeat geometry={kit.box} material={kit.beam} items={plan.cords} />
        <Suspense fallback={null}><Memories /></Suspense>
        {PROJECT_STOPS.map((s, i) => (
          <mesh key={s.id} ref={(m) => { rooms.current[i] = m; }} material={kit.rooms[i]} position={[s.side * (HALL.half + 0.35 + 3.4), HALL.floor + 2.2, s.z]}>
            <boxGeometry args={[6.8, 4.5, 7.6]} />
          </mesh>
        ))}
        <mesh material={kit.floor} rotation-x={-Math.PI / 2} position={[0, HALL.floor, mid]} renderOrder={5}>
          <planeGeometry args={[24, len]} />
        </mesh>
        {GATES.map((z) => (
          <mesh key={z} material={kit.veil} position={[0, HALL.floor + 1.95, z]} renderOrder={30}><planeGeometry args={[4.5, 3.9]} /></mesh>
        ))}
        <mesh material={kit.out} position={[0, HALL.floor + 1.95, HALL.end]}><planeGeometry args={[4.5, 3.9]} /></mesh>
        {PROJECT_STOPS.map((s) => <Suspense key={`b${s.id}`} fallback={null}><BladeSign slug={s.id as Slug} side={s.side as 1 | -1} z={s.z + ALCOVE.halfWidth + 0.45} /></Suspense>)}
        {PROJECT_STOPS.map((s) => <WorldSlot key={s.id} stop={s} tier={tier} />)}
      </group>
    </>
  );
}
