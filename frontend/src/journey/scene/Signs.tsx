import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { bySlug, type Slug } from "@/data/projects";
import { HALL } from "../layout";
import { rig } from "../state";
import { COMMON, OUTPUT } from "./glsl";

/**
 * The projects' own marks, made into signs. NIVAAS, ANSME and KAL-KAR use the logo files from
 * their repositories. SPECORA has none, so it gets the S tile and name its app draws in code.
 */
const ART: Record<Slug, { src: string; w: number; h: number; px: number }> = {
  nivaas: { src: "/media/brand/nivaas.webp", w: 1.12, h: 1.36, px: 560 },
  ansme: { src: "/media/brand/ansme.webp", w: 1.25, h: 1.5, px: 560 },
  specora: { src: "", w: 1.95, h: 0.66, px: 900 },
  "kal-kar": { src: "/media/brand/kal-kar.svg", w: 1.95, h: 0.72, px: 900 },
};
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const tile = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  const k = g.createLinearGradient(x, y, x + s, y + s);
  k.addColorStop(0, "#ffc791"); k.addColorStop(0.6, "#b4652f"); k.addColorStop(1, "#7d3d1b");
  g.fillStyle = k; g.beginPath(); g.roundRect(x, y, s, s, s * 0.24); g.fill();
  g.fillStyle = "#fff4e2"; g.font = `800 ${s * 0.6}px 'DM Sans Variable', 'DM Sans', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("S", x + s / 2, y + s * 0.53); g.textAlign = "left";
};

/** Largest size at which the text still fits. */
const fit = (g: CanvasRenderingContext2D, text: string, font: (px: number) => string, px: number, room: number) => {
  g.font = font(px);
  const w = g.measureText(text).width;
  if (w > room) g.font = font((px * room) / w);
  g.fillText(text, 0, 0);
};

function paint(slug: Slug, img: HTMLImageElement, g: CanvasRenderingContext2D, w: number, h: number, small: boolean) {
  g.clearRect(0, 0, w, h);
  g.textBaseline = "middle"; g.textAlign = "left";
  if (slug === "nivaas") {
    // its cream ground, cut to the arch that is already in the emblem
    g.beginPath(); g.moveTo(0, h); g.lineTo(0, w / 2); g.arc(w / 2, w / 2, w / 2, Math.PI, 0); g.lineTo(w, h); g.closePath(); g.clip();
    g.fillStyle = "#efdfca"; g.fillRect(0, 0, w, h);
    const k = (w * 1.02) / img.width; g.globalCompositeOperation = "multiply"; g.drawImage(img, -w * 0.01, h - img.height * k - h * 0.015, img.width * k, img.height * k);
    g.globalCompositeOperation = "source-over";
  } else if (slug === "ansme") {
    const s = Math.min(w, h * (small ? 1 : 0.8)); g.drawImage(img, (w - s) / 2, 0, s, s * (img.height / img.width));
    if (!small) { g.fillStyle = "#fff1da"; g.textAlign = "center"; g.font = `700 ${h * 0.17}px 'Besley Variable', Besley, Georgia, serif`; g.fillText("ANSME", w / 2, h * 0.91); }
  } else if (slug === "specora") {
    if (small) return tile(g, 0, 0, w);
    tile(g, 0, h * 0.04, h * 0.92);
    g.fillStyle = "#fff1da"; g.save(); g.translate(h * 1.1, h * 0.53); fit(g, "Specora", (px) => `700 ${px}px 'DM Sans Variable', 'DM Sans', sans-serif`, h * 0.58, w - h * 1.16); g.restore();
  } else {
    if (small) { g.drawImage(img, 0, 0, w, w); return; }
    g.drawImage(img, 0, 0, h, h);
    g.fillStyle = "#ece5d8"; g.save(); g.translate(h * 1.14, h * 0.53); fit(g, "KAL KAR", (px) => `700 ${px}px 'Instrument Sans Variable', system-ui, sans-serif`, h * 0.5, w - h * 1.2); g.restore();
  }
}

function useArt(slug: Slug, small = false) {
  const a = ART[slug];
  const img = useLoader(THREE.ImageLoader, a.src || BLANK);
  const size: [number, number] = small ? (slug === "nivaas" ? [a.w, a.h] : [1, 1]) : [a.w, a.h];
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = small ? 384 : a.px; c.height = Math.round((c.width * size[1]) / size[0]);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true;
    const go = () => { paint(slug, img, c.getContext("2d")!, c.width, c.height, small); t.needsUpdate = true; };
    go();
    const face = slug === "ansme" ? "700 40px 'Besley Variable'" : slug === "specora" ? "800 40px 'DM Sans Variable'" : "";
    if (face) document.fonts.load(face).then(go, () => undefined);
    return t;
    // size follows from slug and small
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, img, small, a.px]);
  useEffect(() => () => texture.dispose(), [texture]);
  return { texture, size };
}

/** Lit from behind, a little brighter in the middle, never blown out. */
function SignFace({ texture, size, glow = 0.3 }: { texture: THREE.Texture; size: [number, number]; glow?: number }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uMap: { value: texture } }, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vU; uniform sampler2D uMap; ${COMMON} void main(){ vec2 u=gl_FrontFacing?vU:vec2(1.-vU.x,vU.y); vec4 t=texture2D(uMap,u); if(t.a<.02) discard; float l=.74+.3*exp(-dot(vU-.5,vU-.5)*5.); gl_FragColor=vec4(t.rgb*vec3(1.,.95,.86)*l,t.a); ${OUTPUT} }`,
  }), [texture]);
  const halo = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uG: { value: glow } },
    vertexShader: `varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vU; uniform float uG; ${COMMON} void main(){ gl_FragColor=vec4(mix(AMBER,CHAMP,.35)*pow(max(0.,1.-length(vU)*2.),2.2)*uG,1.); ${OUTPUT} }`,
  }), [glow]);
  useEffect(() => () => { mat.dispose(); halo.dispose(); }, [mat, halo]);
  return (
    <>
      <mesh material={halo} position-z={-0.06} renderOrder={15}><planeGeometry args={[size[0] * 2.1, size[1] * 2.3]} /></mesh>
      <mesh material={mat} renderOrder={16}><planeGeometry args={size} /></mesh>
    </>
  );
}

const BRASS = <meshStandardMaterial color="#d8a35c" metalness={1} roughness={0.25} />;

/** Hangs in the doorway of a world, and moves as if someone just walked under it. */
export function HangingSign({ slug }: { slug: Slug }) {
  const { texture, size } = useArt(slug);
  const g = useRef<THREE.Group>(null!);
  const askew = slug === "kal-kar";
  // rods reach the lintel, the sign hangs where you can read it
  const top = 3.66, drop = slug === "specora" || askew ? 0.85 : 0.66, y = top - drop - size[1] / 2;
  useFrame(({ clock, size: view }) => {
    const t = clock.elapsedTime;
    // a phone sees a narrower slice of the room, so the sign moves to the middle of it
const slim = view.width < view.height * 0.9;
    g.current.position.x = slim ? { nivaas: -0.35, ansme: -0.95, specora: -0.15, "kal-kar": -0.6 }[slug] : { nivaas: -1.62, ansme: -1.7, specora: -1.25, "kal-kar": -1.25 }[slug];
    g.current.scale.setScalar(slim && (slug === "ansme" || askew) ? 0.68 : 1);
    g.current.rotation.z = (askew ? -0.1 : 0) + Math.sin(t * 0.8) * (askew ? 0.035 : 0.008);
    g.current.rotation.y = Math.sin(t * 0.43) * 0.05;
    g.current.visible = rig.inside < 0.35; // once you are in, you know where you are
  });
  const arch = slug === "nivaas";
  return (
    <group position={[0, top, 1.9]} ref={g}>
      {(askew ? [-size[0] * 0.42] : arch ? [0] : [-size[0] * 0.36, size[0] * 0.36]).map((x) => (
        <mesh key={x} position={[x, -drop / 2, -0.01]}><cylinderGeometry args={[0.008, 0.008, drop + 0.06, 6]} />{BRASS}</mesh>
      ))}
      <group position-y={y - top}><SignFace texture={texture} size={size} glow={arch ? 0.34 : 0.26} /></group>
    </group>
  );
}

/** Sticks out of the wall like a shop sign, so you can see who lives there before you arrive. */
export function BladeSign({ slug, side, z }: { slug: Slug; side: 1 | -1; z: number }) {
  const { texture, size } = useArt(slug, true);
  const k = 0.82 / size[1], s: [number, number] = [size[0] * k, size[1] * k];
  const y = HALL.floor + 2.75;
  const g = useRef<THREE.Group>(null!);
  // Its job is done once you are at the door, where the big sign takes over.
  useFrame(({ camera }) => {
    const k = THREE.MathUtils.smoothstep(camera.position.z - z, 2.6, 4.2);
    g.current.visible = k > 0.01;
    g.current.scale.setScalar(Math.max(k, 0.01));
  });
  return (
    <group ref={g} position={[side * (HALL.half - 0.18 - s[0] / 2), y, z]} name={bySlug(slug)?.name}>
      <mesh position={[side * 0.06, s[1] / 2 + 0.07, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.014, 0.014, s[0] + 0.3, 8]} />{BRASS}</mesh>
      <SignFace texture={texture} size={s} glow={0.22} />
    </group>
  );
}
