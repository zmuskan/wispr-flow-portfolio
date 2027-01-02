import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Tier } from "@/lib/capabilities";
import { BRAIN } from "../layout";
import { rig } from "../state";
import { COMMON, OUTPUT } from "./glsl";

/** How far layer `a` (0 top, 6 bottom, fractions allowed) has travelled from home. */
const spot = new THREE.Vector3();
/** Pins the HTML label of each layer to the edge of its slab, and keeps them from touching. */
function labels(root: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }) {
  if (rig.split < 0.02 || rig.split > 0.97) return;
  const narrow = size.width < 760, rem = narrow ? 44 : 100;
  const last = [-1e4, -1e4];
  for (let i = 0; i < 6; i++) {
    const el = document.getElementById(`layer-${i}`);
    if (!el) return;
    const right = i % 2 === 0, w = el.offsetWidth;
    spot.set(0, layerShift(i, rig.split) + [0.5, 0.36, 0.18, -0.02, -0.2, -0.42][i], 0);
    root.localToWorld(spot);
    spot.x += (right ? 0.9 : -0.9) * root.scale.x;
    spot.project(camera);
    const gap = narrow ? 0 : size.width * 0.055 + 14;
    let x = (spot.x * 0.5 + 0.5) * size.width + (right ? gap : -gap - w);
    x = Math.min(size.width - w - (narrow ? 16 : 60), Math.max(narrow ? 16 : 24, x));
    let y = Math.max(70, (0.5 - spot.y * 0.5) * size.height - 20);
    y = Math.max(y, last[right ? 1 : 0] + rem);
    last[right ? 1 : 0] = y;
    el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    el.style.opacity = String(THREE.MathUtils.smoothstep(rig.split, 0.1 + i * 0.05, 0.25 + i * 0.05));
  }
}

export const layerShift = (a: number, split: number) => (3.5 - a) * BRAIN.gap * split;

const glassVertex = /* glsl */ `
  attribute vec3 color; varying vec3 vN,vV,vC,vP;
  void main(){
    vC=color; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz;
    vec4 mv=viewMatrix*w; vN=normalize(normalMatrix*normal); vV=-normalize(mv.xyz);
    gl_Position=projectionMatrix*mv;
  }`;

function glassMaterial(back: boolean, shared: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uLayer: { value: 0 } },
    side: back ? THREE.BackSide : THREE.FrontSide,
    transparent: true, depthWrite: !back,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: glassVertex,
    fragmentShader: /* glsl */ `
      varying vec3 vN,vV,vC,vP; uniform float uTime,uShow,uHeat,uNear,uLayer; ${COMMON}
      void main(){
        vec3 N=normalize(${back ? "-vN" : "vN"}), V=normalize(vV);
        float nv=clamp(dot(N,V),0.,1.), fres=pow(1.-nv,2.4);
        float fold=vC.r, cut=vC.g, flat_=smoothstep(.04,.13,cut);
        /* Light pooled in the folds, the way it gathers at the bottom of thick glass. */
        float breath=.72+.28*sin(uTime*.7+vP.y*2.6+vP.x*1.7);
        float travel=smoothstep(.55,1.,sin(vP.z*2.2-uTime*.9+vP.y*3.)*.5+.5);
        float pool=pow(fold,1.7)*(1.-cut);
        vec3 refr=studio(refract(-V,N,.74)), refl=studio(reflect(-V,N));
        vec3 c=vec3(0.);
        ${back ? /* glsl */ `
        c += CHAMP*pow(fold,4.)*(1.-cut)*.09*breath + EMBER*fres*.02 + refr*.006;
        float a=.06;` : /* glsl */ `
        c += refr*vec3(.085,.046,.02)*(.2+.8*nv)*(1.-.8*flat_);
        c += refl*vec3(1.,.72,.4)*(.07+.8*fres)*(1.-.88*flat_);
        c += mix(AMBER,CHAMP,fres)*pow(fres,1.5)*.6*(1.-.8*flat_);
        /* A faint drift of champagne and copper through the body of the glass, like colour pulled by hand. */
        float pull=fbm(vec2(vP.x*1.7+vP.z*1.3, vP.y*2.2+uTime*.03)); c += mix(EMBER,FIRE,smoothstep(.3,.65,pull))*.075*(1.-cut)*(.4+.6*nv);
        float vein=pow(fold,5.)*(1.-cut);
        float low=smoothstep(1.3,-1.1,vP.y);
        c += AMBER*pool*.09*breath*low + mix(FIRE,IVORY,vein*.6)*vein*(.75*breath+1.2*travel)*(.3+.7*low)*(.85+uHeat*.3);
        c += mix(AMBER,CHAMP,cut*cut)*pow(cut,7.)*(.4+uHeat*.6);
        c += CHAMP*smoothstep(.1,.4,cut)*.014;
        float a=.3+.45*fres-.1*flat_;`}
        c = 1.-exp(-c*1.15);
        /* Dissolve what is about to touch the lens. */
        float d=length(vP-cameraPosition), near=smoothstep(.35,1.9,d);
        float s=uShow*near;
        gl_FragColor=vec4(c*s,a*s);
        ${OUTPUT}
      }`,
  });
}

/** Gold threads that run through every layer and stretch as the layers part. */
function threads(count: number) {
  let seed = 31;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pos: number[] = [], lay: number[] = [], t: number[] = [], dots: number[] = [], dl: number[] = [];
  const layerOf = (y: number) => {
    const cuts = [0.9, 0.47, 0.27, 0.08, -0.11, -0.31, -0.54, -1.14];
    for (let i = 0; i < 7; i++) if (y >= cuts[i + 1]) return i + (cuts[i] - y) / (cuts[i] - cuts[i + 1]) - 0.5;
    return 6;
  };
  for (let i = 0; i < count; i++) {
    const side = rnd() < 0.5 ? -1 : 1, a = rnd() * Math.PI * 2, e = Math.acos(rnd() * 1.5 - 0.6);
    const end = new THREE.Vector3(side * (0.14 + Math.abs(Math.cos(a)) * Math.sin(e) * 0.55), 0.14 + Math.cos(e) * 0.5, Math.sin(a) * Math.sin(e) * 0.82);
    const start = new THREE.Vector3(side * 0.06, -0.5 + rnd() * 0.15, -0.3);
    const c = new THREE.CubicBezierCurve3(start, new THREE.Vector3(side * 0.07, -0.05, -0.2), new THREE.Vector3(side * 0.12, 0.2, end.z * 0.4), end);
    const pts = c.getPoints(18);
    pts.forEach((p, k) => {
      if (!k) return;
      const q = pts[k - 1];
      pos.push(q.x, q.y, q.z, p.x, p.y, p.z); lay.push(layerOf(q.y), layerOf(p.y)); t.push((k - 1) / 18, k / 18);
    });
    dots.push(end.x, end.y, end.z); dl.push(layerOf(end.y));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aLay", new THREE.Float32BufferAttribute(lay, 1));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(t, 1));
  const p = new THREE.BufferGeometry();
  p.setAttribute("position", new THREE.Float32BufferAttribute(dots, 3));
  p.setAttribute("aLay", new THREE.Float32BufferAttribute(dl, 1));
  return [g, p] as const;
}

export default function Brain({ tier }: { tier: Tier }) {
  const gltf = useGLTF(`/models/brain${tier === "low" ? ".lite" : ""}.glb`);
  const root = useRef<THREE.Group>(null!);
  const layers = useRef<THREE.Group[]>([]);
  const hoops = useRef<THREE.Mesh[]>([]);
  const glow = useRef<THREE.Mesh>(null!);

  const shared = useMemo(() => ({ uTime: { value: 0 }, uShow: { value: 0 }, uHeat: { value: 0 }, uNear: { value: 0 }, uSplit: { value: 0 } }), []);
  const mats = useMemo(() => ({ back: glassMaterial(true, shared), front: glassMaterial(false, shared) }), [shared]);
  const meshes = useMemo(
    () => Array.from({ length: 7 }, (_, i) => {
      const m = gltf.scene.getObjectByName(`layer${i}`) as THREE.Mesh;
      m.updateWorldMatrix(true, false);
      return { geometry: m.geometry, matrix: m.matrixWorld.clone() };
    }),
    [gltf],
  );
  const [lines, dots] = useMemo(() => threads(tier === "low" ? 70 : 140), [tier]);
  const threadMat = useMemo(() => {
    const vertex = (size: string) => /* glsl */ `
      attribute float aLay; attribute float aT; uniform float uSplit; varying float vT,vD;
      void main(){ vT=aT; vec3 p=position; p.y+=(3.5-aLay)*${BRAIN.gap.toFixed(2)}*uSplit;
        vec4 mv=modelViewMatrix*vec4(p,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; ${size} }`;
    const opts = { uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    return {
      line: new THREE.ShaderMaterial({ ...opts, vertexShader: vertex(""), fragmentShader: `varying float vT,vD; uniform float uTime,uShow,uSplit; ${COMMON}
        void main(){ float pulse=smoothstep(.06,0.,abs(fract(vT-uTime*.16)-.5)); gl_FragColor=vec4((AMBER*.2+FIRE*pulse*.7)*smoothstep(.0,.55,vT)*uShow*(.2+.8*uSplit)*smoothstep(.3,1.3,vD),1.); ${OUTPUT} }` }),
      dot: new THREE.ShaderMaterial({ ...opts, vertexShader: vertex("gl_PointSize=min(26.,26./vD);").replace("attribute float aT;", "const float aT=1.;"), fragmentShader: `varying float vT,vD; uniform float uShow,uSplit; ${COMMON}
        void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(FIRE*smoothstep(.5,.0,r)*uShow*(.25+.55*uSplit)*smoothstep(.3,1.3,vD),1.); ${OUTPUT} }` }),
    };
  }, [shared]);
  useEffect(() => () => { mats.back.dispose(); mats.front.dispose(); threadMat.line.dispose(); threadMat.dot.dispose(); lines.dispose(); dots.dispose(); }, [mats, threadMat, lines, dots]);

  // The instrument it is mounted in: graduated brass hoops, one to a layer.
  const hoop = useMemo(() => new THREE.TorusGeometry(1.34, 0.0055, 6, 160), []);
  const brass = useMemo(() => new THREE.ShaderMaterial({
    uniforms: shared, transparent: true,
    vertexShader: glassVertex.replace("attribute vec3 color; ", "").replace("vC=color;", "vC=vec3(uv,0.);"),
    fragmentShader: `varying vec3 vN,vV,vC,vP; uniform float uShow,uSplit; ${COMMON}
      void main(){ vec3 N=normalize(vN),V=normalize(vV); float tick=step(.8,fract(vC.x*180.));
        vec3 c=studio(reflect(-V,N))*vec3(.75,.47,.22)*.9+vec3(.05,.022,.007); c*=.45+.75*tick;
        float d=length(vP-cameraPosition); gl_FragColor=vec4(c,uShow*(.25+.75*uSplit)*smoothstep(.4,1.4,d)); ${OUTPUT} }`,
  }), [shared]);
  // Gold leaf, shaken loose when the layers part.
  const leaf = useMemo(() => {
    const n = tier === "low" ? 60 : 150, g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    const a = new Float32Array(n * 4);
    for (let i = 0; i < a.length; i++) a[i] = Math.random();
    g.setAttribute("aS", new THREE.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    return g;
  }, [tier]);
  const leafMat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aS; uniform float uTime,uSplit; varying vec2 vU; varying vec3 vN,vV; varying float vD;
      void main(){ vU=position.xy; float t=uTime*(.25+aS.w*.5)+aS.x*40.; float c=cos(t),s=sin(t); mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,cos(t*.7),sin(t*.7),0.,-sin(t*.7),cos(t*.7));
        float a=aS.x*6.283+uTime*.03, r=(.5+aS.y*1.3)*(.5+.7*uSplit); vec3 o=vec3(cos(a)*r, (fract(aS.z-uTime*.012)-.5)*2.9, sin(a)*r);
        vec4 mv=modelViewMatrix*vec4(o+R*position*(.012+.03*aS.w*aS.w),1.); vN=normalize(normalMatrix*(R*vec3(0.,0.,1.))); vV=-normalize(mv.xyz); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vU; varying vec3 vN,vV; varying float vD; uniform float uShow,uSplit; ${COMMON}
      void main(){ float edge=.42+.1*vnoise(vU*9.+vN.xy*3.); if(length(vU)>edge) discard; float g=pow(abs(dot(normalize(vN),normalize(vV+vec3(-.5,.7,.3)))),7.);
        gl_FragColor=vec4(mix(AMBER*.12,CHAMP*1.5,g)*uShow*smoothstep(.02,.5,uSplit)*smoothstep(.5,1.6,vD),1.); ${OUTPUT} }`,
  }), [shared]);
  useEffect(() => () => { leaf.dispose(); leafMat.dispose(); }, [leaf, leafMat]);
  const haze = useMemo(() => new THREE.ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vU; uniform float uTime,uShow,uSplit; ${COMMON}
      void main(){ float r=length(vU*vec2(1.,1.15)); float h=fbm(vU*4.+uTime*vec2(.03,-.02));
        float shaft=smoothstep(.16,.0,abs(vU.x+.16+vU.y*.5))*smoothstep(-.5,.5,vU.y);
        float rays=pow(.5+.5*sin(atan(vU.y-.32,vU.x)*23.+fbm(vU*3.+uTime*.02)*5.),3.)*smoothstep(.62,.0,length(vU-vec2(0.,.32)))*.5;
        vec3 c=mix(vec3(.075,.024,.006),vec3(.12,.055,.02),h)*pow(max(0.,1.-r*2.),2.2)*(.35+1.1*h)+vec3(.075,.04,.018)*(shaft*h+rays*h)*smoothstep(.5,.2,r);
        gl_FragColor=vec4(c*uShow*(1.-smoothstep(.6,.72,uSplit)),1.); ${OUTPUT} }`,
  }), [shared]);

  useFrame(({ camera, size }, dt) => {
    const show = THREE.MathUtils.smoothstep(rig.shatter, 0.02, 0.4);
    const on = rig.crack > 0.2 && rig.z > -13;
    root.current.visible = on;
    if (!on) return;
    shared.uTime.value += Math.min(dt, 0.05);
    shared.uShow.value = show;
    shared.uHeat.value = rig.heat;
    shared.uSplit.value = rig.split;
    const s = BRAIN.scale * (0.9 + rig.arrive * 0.1);
    root.current.scale.setScalar(s);
    root.current.position.set(0, -BRAIN.seam * s, BRAIN.z);
    // Turns to three-quarter profile, then squares up as its layers open to let you through.
    const settle = THREE.MathUtils.smoothstep(rig.split, 0.25, 1);
    root.current.rotation.y = THREE.MathUtils.lerp(-2.05 + rig.arrive * 0.95 + Math.sin(shared.uTime.value * 0.16) * 0.12, -1.25, settle) + rig.pointer.x * 0.1;
    root.current.rotation.x = rig.pointer.y * -0.04 * (1 - settle);
    layers.current.forEach((g, i) => {
      g.position.y = layerShift(i, rig.split);
      g.rotation.y = Math.sin(i * 2.1) * 0.16 * rig.split;
    });
    hoops.current.forEach((m, i) => {
      const home = [0.47, 0.27, 0.08, -0.11, -0.31, -0.54][i];
      m.position.y = home + layerShift(i + 0.5, rig.split) * (i < 3 ? 1 : i === 3 ? 0 : 1);
      m.scale.setScalar(0.72 + 0.28 * THREE.MathUtils.smoothstep(rig.split, 0, 0.6) - Math.abs(i - 2) * 0.045);
      m.visible = i !== 3;
    });
    labels(root.current, camera, size);
    glow.current.quaternion.copy(root.current.quaternion).invert().multiply(camera.quaternion);
  });

  return (
    <group ref={root} visible={false}>
      {meshes.map((m, i) => (
        <group key={i} ref={(g) => { if (g) layers.current[i] = g; }}>
          <mesh geometry={m.geometry} material={mats.back} matrix={m.matrix} matrixAutoUpdate={false} renderOrder={1} />
          <mesh geometry={m.geometry} material={mats.front} matrix={m.matrix} matrixAutoUpdate={false} renderOrder={3} />
        </group>
      ))}
      <lineSegments geometry={lines} material={threadMat.line} renderOrder={2} />
      <points geometry={dots} material={threadMat.dot} renderOrder={2} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} ref={(m) => { if (m) hoops.current[i] = m; }} geometry={hoop} material={brass} rotation-x={Math.PI / 2} />
      ))}
      <mesh geometry={leaf} material={leafMat} renderOrder={4} frustumCulled={false} />
      <mesh ref={glow} material={haze} renderOrder={0} frustumCulled={false}><planeGeometry args={[9, 7]} /></mesh>
    </group>
  );
}
