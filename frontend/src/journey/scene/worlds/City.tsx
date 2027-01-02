import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { LOCALITIES } from "@/data/bengaluru";
import type { Tier } from "@/lib/capabilities";
import { getUI, getWorlds, setWorlds } from "../../state";
import { COMMON, OUTPUT } from "../glsl";

/**
 * Bengaluru, as NIVAAS knows it. Every lit cluster stands on a verified reference point;
 * its height is how many listings that locality has in the June 2021 file.
 */
export default function City({ tier }: { tier: Tier }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const pin = useRef<THREE.Group>(null!);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSel: { value: 0 }, uLens: { value: 0 } }), []);

  const train = useRef<THREE.InstancedMesh>(null!);
  // An elevated line, because a city without somewhere to be is a model.
  const metro = useMemo(() => {
    const names = ["Whitefield", "Marathahalli", "Indiranagar", "Jayanagar", "JP Nagar", "HSR Layout", "Koramangala"];
    const stops = names.map((n) => LOCALITIES.find((l) => l.name === n)).filter((l) => !!l).map((l) => new THREE.Vector3(l.x, 0.34, l.z));
    const curve = new THREE.CatmullRomCurve3(stops.length > 3 ? stops : [new THREE.Vector3(-1, 0.34, 0), new THREE.Vector3(0, 0.34, -1), new THREE.Vector3(1, 0.34, 0), new THREE.Vector3(0, 0.34, 1)], true, "centripetal");
    const posts = new THREE.BufferGeometry().setFromPoints(curve.getSpacedPoints(70).flatMap((p) => [p, new THREE.Vector3(p.x, 0, p.z)]));
    return { curve, rail: new THREE.TubeGeometry(curve, 220, 0.008, 5, true), posts };
  }, []);
  const o3 = useMemo(() => new THREE.Object3D(), []);

  const { geo, mats, count, roads } = useMemo(() => {
    let seed = 91;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const list: [number, number, number, number, number, number][] = [];
    // A few streets ask several lakhs a month. Capped, or the rest of the city would be a lawn.
    const maxRent = 60000, maxN = LOCALITIES[0].listings;
    LOCALITIES.forEach((l, i) => {
      const tall = 0.07 + Math.pow(l.listings / maxN, 0.5) * 0.95;
      const n = tier === "high" ? 15 : 8;
      for (let k = 0; k < n; k++) {
        const r = Math.sqrt(k / n) * 0.145, a = k * 2.4 + i;
        list.push([l.x + Math.cos(a) * r, l.z + Math.sin(a) * r, 0.026 + rnd() * 0.03, tall * (k ? 0.3 + rnd() * 0.55 : 1), i, Math.min(1, l.rent / maxRent)]);
      }
    });
    for (let k = 0; k < (tier === "high" ? 1500 : 500); k++) {
      const r = Math.sqrt(rnd()) * 2.35, a = rnd() * 6.283;
      list.push([Math.cos(a) * r, Math.sin(a) * r, 0.022 + rnd() * 0.035, 0.02 + rnd() * rnd() * 0.16, -1, 0.3]);
    }
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    geo.setAttribute("aInfo", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l, i) => [l[4], l[5], i * 0.37 % 1, l[3]])), 4));
    const o = new THREE.Object3D();
    const mats = list.map((l) => {
      o.position.set(l[0], 0, l[1]); o.scale.set(l[2] * 2, l[3], l[2] * 2); o.rotation.y = 0.35; o.updateMatrix();
      return o.matrix.clone();
    });
    // each locality to its two nearest neighbours, which happens to draw something like a road map
    const seg: number[] = [], along: number[] = [];
    LOCALITIES.forEach((a) => {
      [...LOCALITIES].sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)).slice(1, 4)
        .forEach((b) => { const r = rnd() * 9; seg.push(a.x, 0.012, a.z, b.x, 0.012, b.z); along.push(0, r, Math.hypot(a.x - b.x, a.z - b.z), r); });
    });
    const roads = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
    roads.setAttribute("aT", new THREE.Float32BufferAttribute(along, 2));
    return { geo, mats, count: list.length, roads };
  }, [tier]);

  useEffect(() => {
    mats.forEach((m, i) => mesh.current.setMatrixAt(i, m));
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [mats]);

  useFrame((_, dt) => {
    for (let i = 0; i < 10; i++) {
      const u = (uniforms.uTime.value * 0.021 + (i < 5 ? 0 : 0.5) + (i % 5) * 0.0085) % 1;
      const p = metro.curve.getPointAt(u), n = metro.curve.getPointAt((u + 0.004) % 1);
      o3.position.copy(p); o3.position.y += 0.022; o3.lookAt(n.x, n.y + 0.022, n.z); o3.updateMatrix();
      train.current.setMatrixAt(i, o3.matrix);
    }
    train.current.instanceMatrix.needsUpdate = true;
    const w = getWorlds(), l = LOCALITIES[w.city], k = 1 - Math.exp(-dt * 6);
    uniforms.uTime.value += Math.min(dt, 0.05);
    uniforms.uSel.value = w.city;
    uniforms.uLens.value += ((w.cityLens === "rent" ? 1 : 0) - uniforms.uLens.value) * k;
    pin.current.position.x += (l.x - pin.current.position.x) * k;
    pin.current.position.z += (l.z - pin.current.position.z) * k;
  });

  const pick = (e: ThreeEvent<MouseEvent>) => {
    if (getUI().world !== "nivaas") return;
    e.stopPropagation();
    const p = e.object.worldToLocal(e.point.clone());
    let best = 0, d = Infinity;
    LOCALITIES.forEach((l, i) => { const q = Math.hypot(l.x - p.x, l.z + p.y); if (q < d) { d = q; best = i; } });
    setWorlds({ city: best });
  };

  return (
    <group position={[0, 0.5, 0]}>
      <instancedMesh ref={mesh} args={[geo, undefined, count]} frustumCulled={false}>
        <shaderMaterial uniforms={uniforms}
          vertexShader={`attribute vec4 aInfo; varying vec4 vI; varying vec3 vL,vN; varying float vD; uniform float uSel,uLens;
            void main(){ vI=aInfo; vL=position; vN=normal; vec4 p=instanceMatrix*vec4(position,1.); p.y*=mix(1.,.35+aInfo.y*1.25,uLens*step(0.,aInfo.x)); vec4 mv=modelViewMatrix*p; vD=-mv.z; gl_Position=projectionMatrix*mv; }`}
          fragmentShader={`varying vec4 vI; varying vec3 vL,vN; varying float vD; uniform float uTime,uSel,uLens; ${COMMON}
            void main(){ float real=step(0.,vI.x), sel=1.-step(.5,abs(vI.x-uSel));
              vec2 f=vec2(abs(vN.x)>.5?vL.z:vL.x, vL.y)*vec2(3.,max(3.,vI.w*26.)); vec2 id=floor(f), q=fract(f);
              float h=hash21(id+vI.z*57.+vN.xz*9.); float on=step(.46,h)*step(.16,q.x)*step(q.x,.8)*step(.25,q.y)*step(q.y,.78)*(1.-step(.5,abs(vN.y)));
              float tw=.75+.25*sin(uTime*(.3+h)+h*40.);
              float top=step(.5,vN.y); float heat=mix(.55,vI.y,uLens);
              vec3 c=vec3(.013,.006,.003)*(.45+vL.y*.9+.5*max(0.,vN.x));
              c+=mix(EMBER,FIRE,heat)*on*tw*mix(.05,.95,real)*(.5+heat); c+=mix(COPPER,CHAMP,vL.y)*max(0.,dot(vN,normalize(vec3(.5,.35,-.8))))*(.05+.08*real);
              c+=CHAMP*top*real*.08 + EMBER*exp(-vL.y*vI.w*9.)*.06;
              c+=sel*(FIRE*on*1.1+AMBER*(.12+.35*top));
              gl_FragColor=vec4(c*exp(-pow(vD*.05,2.)),1.); ${OUTPUT} }`} />
      </instancedMesh>
      <lineSegments geometry={roads}>
        {/* headlights one way, tail-lights the other */}
        <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={`attribute vec2 aT; varying vec2 vT; void main(){ vT=aT; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
          fragmentShader={`varying vec2 vT; uniform float uTime; ${COMMON} void main(){ float s=vT.x*9.; float a=pow(fract(s-uTime*(.5+fract(vT.y)*.5)+vT.y),9.), b=pow(fract(-s-uTime*.55+vT.y*3.),9.); gl_FragColor=vec4(AMBER*.1+CHAMP*a*1.1+EMBER*b*.9,1.); ${OUTPUT} }`} />
      </lineSegments>
      <mesh geometry={metro.rail}><meshBasicMaterial color={[0.75, 0.4, 0.17]} /></mesh>
      <lineSegments geometry={metro.posts}><lineBasicMaterial color="#7a4320" /></lineSegments>
      <instancedMesh ref={train} args={[undefined, undefined, 10]} frustumCulled={false}><boxGeometry args={[0.028, 0.034, 0.07]} /><meshBasicMaterial color={[1.25, 0.95, 0.62]} /></instancedMesh>
      <mesh position-y={-0.16}>
        <cylinderGeometry args={[2.5, 2.42, 0.3, 96]} />
        <meshStandardMaterial color="#5a3018" metalness={0.85} roughness={0.34} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={-0.012}><torusGeometry args={[2.5, 0.012, 8, 128]} /><meshStandardMaterial color="#c08a4a" metalness={1} roughness={0.25} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.001} onClick={pick}
        onPointerOver={() => { if (getUI().world === "nivaas") document.body.style.cursor = "crosshair"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
        <circleGeometry args={[2.47, 64]} />
        <meshStandardMaterial color="#0c0604" roughness={0.55} metalness={0.3} />
      </mesh>
      <group ref={pin}>
        <mesh position-y={1.1} renderOrder={20}>
          <cylinderGeometry args={[0.006, 0.006, 2.2, 6]} />
          <meshBasicMaterial color={[1.6, 0.95, 0.42]} transparent opacity={0.9} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.015} renderOrder={20}>
          <ringGeometry args={[0.17, 0.182, 48]} />
          <meshBasicMaterial color={[1.6, 0.95, 0.42]} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
