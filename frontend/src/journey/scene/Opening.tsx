import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Tier } from "@/lib/capabilities";
import { rig } from "../state";
import { COMMON, OUTPUT } from "./glsl";

const DIR = "/media/portrait/";
const FRAMES = 54;
const PIC_ASPECT = 1128 / 580;
/** The film is packed: picture on top, and a half-size cut-out of the person underneath. */
const FILM = 580 / 872;
/** Narrower than this, the name goes on two lines above the head. */
const STACK = 0.62;
/** Portrait height on screen, as a share of half the viewport. */
const idleHeight = (a: number) => (a < STACK ? 0.47 : Math.min(0.74, a * 0.62));

/**
 * My name, drawn once into a texture so the scene can light it and stand me in front of it.
 * The real heading is in the page for everyone who is not looking at pixels.
 */
function nameTexture(stacked: boolean) {
  const c = document.createElement("canvas");
  c.width = stacked ? 1024 : 3072; c.height = stacked ? 640 : 480;
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  const draw = () => {
    const g = c.getContext("2d")!;
    g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
    const fit = (text: string, x: number, width: number, y: number, squeeze = 1, track = 0) => {
      g.letterSpacing = `${track}px`;
      g.font = "430 400px 'Bodoni Moda Variable', 'Bodoni 72', Didot, Georgia, serif";
      const m = g.measureText(text), k = width / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight - track);
      g.save(); g.translate(x + m.actualBoundingBoxLeft * k, y); g.scale(k, k * squeeze); g.fillText(text, 0, 0); g.restore();
    };
    if (stacked) { fit("ZAIBA", 12, 1000, 300, 0.92); fit("MUSKAN", 12, 1000, 606, 1.16); }
    else {
      // a breath between the words, about the width of a head
      const gap = 500, w = c.width - 24 - gap, a = w * 0.456;
      fit("ZAIBA", 12, a, 452, 1.2, 18); fit("MUSKAN", 12 + a + gap, w - a, 452, 1.2);
    }
    t.needsUpdate = true;
  };
  document.fonts.load("430 100px 'Bodoni Moda Variable'", "ZAIBA").then(draw, draw);
  return t;
}

/** Where the eye is in the footage, traced by hand: [dolly progress, u, v]. */
const EYE: [number, number, number][] = [
  [0, 0.457, 0.36], [0.22, 0.456, 0.368], [0.33, 0.46, 0.381], [0.44, 0.475, 0.401], [0.5, 0.485, 0.421],
  [0.56, 0.502, 0.441], [0.67, 0.537, 0.478], [0.78, 0.556, 0.506], [0.89, 0.571, 0.514], [1, 0.577, 0.516],
];
const eyeAt = (t: number) => {
  const i = Math.max(1, EYE.findIndex((k) => k[0] >= t));
  const [a, b] = [EYE[i - 1], EYE[i]];
  const k = (t - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] as const;
};

const PICTURE = /* glsl */ `
  uniform sampler2D uVideo, uFrame, uEyeTex, uMatte, uDollyMatte, uName;
  uniform vec2 uC, uEyeS, uPointer;
  uniform float uH, uAspect, uTime, uDolly, uIris, uIrisR, uUseFrame, uLive, uNameOn, uMatteAt, uStack;
  uniform vec4 uNameBox;

  vec3 grade(vec3 c){
    c = pow(max(c,0.), vec3(1.16,1.2,1.27));
    return c*vec3(1.06,.98,.88);
  }

  /* Dashes of amber static. Each row flickers on its own clock. */
  float dashes(vec2 s, float rows, float seed){
    float r = floor(s.y*rows), fy = abs(fract(s.y*rows)-.5);
    float n = hash11(r+seed*71.);
    float beat = floor(uTime*(.35+n*1.1)+n*9.);
    float on = step(.8, hash11(r*3.1+beat+seed));
    float x0 = (hash11(r*1.7+beat*2.3+seed)*2.-1.)*max(uAspect,1.);
    float len = .03+.3*pow(hash11(r*5.3+beat+seed),3.);
    float dx = s.x-x0;
    float body = step(0.,dx)*step(dx,len)*(.35+.65*dx/len);
    return on*body*smoothstep(.045,.0,fy);
  }

  vec3 irisColor(vec2 q){
    float r = length(q), a = atan(q.y,q.x);
    float warp = vnoise(vec2(a*3.,r*4.))*.35;
    float fib = vnoise(vec2(a*34.+warp*3., r*3.2))*.6 + vnoise(vec2(a*78., r*5.+4.))*.4;
    float fib2 = pow(vnoise(vec2(a*18.+sin(r*9.)*.4, r*2.)),2.);
    float pupil = .33+.012*sin(uTime*1.3);
    float t = smoothstep(pupil,1.,r);
    vec3 c = mix(vec3(.10,.033,.009), vec3(.035,.012,.004), t);
    c += vec3(.55,.19,.04)*pow(fib,2.4)*(1.-t*.62);
    c += vec3(.9,.38,.09)*fib2*smoothstep(.2,.0,abs(r-pupil-.13))*.75;
    float crypt = smoothstep(.62,.8,vnoise(vec2(a*9.,r*6.+8.)))*smoothstep(.95,.5,r);
    c *= 1.-crypt*.65;
    float lit = .45+1.25*pow(max(0.,dot(normalize(q+1e-4),normalize(vec2(.55,-.75)))),1.6);
    c *= lit*mix(.3,1.,smoothstep(.15,.9,uIris));
    c *= smoothstep(1.04,.84,r)*.94+.06;
    c *= smoothstep(pupil-.02,pupil+.045,r);
    return c;
  }

  vec3 picture(vec2 s){
    vec2 hs = vec2(uH*${PIC_ASPECT.toFixed(5)}, uH);
    vec2 p = (s-uC)/hs;
    vec2 uv = p*.5+.5;
    vec2 cuv = clamp(uv,.004,.996);
    vec3 vid = texture2D(uVideo,mix(cuv,vec2(cuv.x,cuv.y*${FILM.toFixed(6)}+${(1 - FILM).toFixed(6)}),uLive)).rgb;
    vid = mix(vid, pow(vid,vec3(2.2)), uLive); // video arrives as sRGB, stills are already linear
    vec3 pic = mix(vid, texture2D(uFrame,cuv).rgb, uUseFrame);
    pic = mix(pic, texture2D(uEyeTex,cuv).rgb, smoothstep(.0,.25,uIris));
    pic = grade(pic);

    /* Past the edge of the film the same room carries on, out of focus. */
    float open = 1.-smoothstep(.5,.92,uDolly);
    float hz = fbm(s*1.5+vec2(uTime*.035,-uTime*.02));
    float fall = exp(-dot((s-uC)*vec2(.62,1.)/max(uH,.3)*.7,(s-uC)*vec2(.62,1.)/max(uH,.3)*.7));
    float floorGlow = exp(-pow((p.y+1.05)*2.4,2.))*exp(-p.x*p.x*2.2);
    vec3 room = vec3(.05,.0225,.0088)*(.02+1.1*fall*fall)*(.35+1.1*hz) + vec3(.07,.03,.011)*floorGlow*(.4+.7*hz);
    float m = smoothstep(1.,.5,abs(p.x))*smoothstep(1.,.66,p.y)*smoothstep(-1.,-.5,p.y);
    vec3 c = mix(room, pic*mix(vec3(1.),mix(vec3(.62,.34,.16),vec3(1.),m),open), mix(1.,m,open));
    float quiet = 0.; /* nothing bright may run through the letters */
    if(uNameOn>.001){
      vec2 nu = (s-uNameBox.xy)/uNameBox.zw*.5+.5;
      float ink = (nu.x>0.&&nu.x<1.&&nu.y>0.&&nu.y<1.) ? texture2D(uName,nu).r : 0.;
      /* The cut-out: from the film itself, then from a small sheet once the camera starts moving. */
      float still = mix(texture2D(uMatte,cuv).r, texture2D(uVideo,vec2(cuv.x*.5,cuv.y*${(290 / 872).toFixed(6)})).r, uLive);
      float fr = clamp(uMatteAt,0.,11.), f0=floor(fr), f1=min(f0+1.,11.); vec2 su=vec2(clamp(uv.x,.01,.99),clamp(uv.y,.01,.99));
      float d0=texture2D(uDollyMatte,vec2((mod(f0,4.)+su.x)/4., 1.-(floor(f0/4.)+1.-su.y)/3.)).r;
      float d1=texture2D(uDollyMatte,vec2((mod(f1,4.)+su.x)/4., 1.-(floor(f1/4.)+1.-su.y)/3.)).r;
      float me = mix(still, mix(d0,d1,fr-f0), uUseFrame);
      vec2 in_ = step(abs(p),vec2(1.)); me *= in_.x*in_.y*smoothstep(-1.,-.55,p.y);
      quiet = smoothstep(-.1,.1,nu.y)*smoothstep(1.1,.9,nu.y)*uNameOn;
      float away = uStack>.5 ? 0. : quiet*smoothstep(.34,.27,nu.x)*(1.-me);
      c = mix(c, min(c, room*1.6+vec3(.05,.022,.008)), away);
      /* Champagne at the top of each letter, copper at its foot, and the studio lamps burning through. */
      float shine = .5+.5*sin(s.x*1.3-uTime*.22+s.y*2.);
      vec3 gold = mix(vec3(.86,.43,.16), vec3(1.,.84,.6), smoothstep(.1,.72,uStack>.5?fract(nu.y*2.02):nu.y));
      gold *= .74+.26*shine*shine; gold += dot(c,vec3(.33))*vec3(.5,.34,.18);
      c = mix(c, gold, ink*(1.-smoothstep(.1,.8,me))*uNameOn);
    }
    c += FIRE*(dashes(s+uPointer*.012,26.,1.)*.55+dashes(s*vec2(1.,1.)+uPointer*.03,61.,2.)*.32)*open*(1.-quiet)*smoothstep(.25,.9,abs(p.x));

    if(uIris>.001){
      vec2 q = (s-uEyeS)/uIrisR;
      float grow = smoothstep(.12,.62,uIris);
      float mask = smoothstep(mix(.55,1.12,grow), mix(.2,.98,grow), length(q*vec2(1.,mix(1.35,1.,grow))))*smoothstep(.08,.45,uIris);
      vec3 ir = irisColor(q);
      /* Wet surface: the room it is looking at slides across. */
      vec2 w = q*(1.+.16*dot(q,q)) - vec2(-.42+uIris*.34+uPointer.x*.1, .4-uIris*.07+uPointer.y*.08);
      float soft = .05;
      float pane = smoothstep(.16+soft,.16-soft,abs(w.x+w.y*.12))*smoothstep(.23+soft,.23-soft,abs(w.y));
      pane *= 1.-.6*smoothstep(.03,.008,min(abs(w.x+w.y*.12),abs(w.y+.04)));
      ir += IVORY*pane*(.16+.3*vnoise(w*9.+3.))*(.6+w.y*1.6);
      float arc = smoothstep(.06,.0,abs(length(q-vec2(.05,.1))-.86))*smoothstep(-.1,.9,q.y)*.1;
      ir += FIRE*arc;
      c = mix(c, ir, mask);
      float dim = smoothstep(.3,1.,uIris);
      c *= 1.-dim*.8*smoothstep(.95,1.7,length(q));
    }
    c *= 1.-.55*smoothstep(.55,1.5,length(s*vec2(.75/max(uAspect,.6),.72)));
    c += (hash21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.009;
    return max(c,0.);
  }
`;

/**
 * A struck pane: long cracks run out from the point of impact and short ones link
 * them into rings. Every piece is a solid with sides, so it catches light on its edges.
 */
function shardGeometry(aspect: number, spokes: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const hit = [0.05, -0.03];
  const reach = Math.hypot(aspect, 1) * 1.3;
  const radii = [0, 0.045, 0.11, 0.21, 0.35, 0.55, 0.85, 1.3, reach + 0.6];
  const angles = Array.from({ length: spokes }, (_, k) => ((k + rnd() * 0.72) / spokes) * Math.PI * 2);
  const node = radii.map((r, i) =>
    angles.map((a0) => {
      const a = a0 + (rnd() - 0.5) * (0.5 / spokes) * Math.min(i, 3);
      const rr = r * (i === 0 || i === radii.length - 1 ? 1 : 0.78 + rnd() * 0.46);
      return [hit[0] + Math.cos(a) * rr, hit[1] + Math.sin(a) * rr] as [number, number];
    }),
  );
  const cells: [number, number][][] = [];
  for (let i = 0; i < radii.length - 1; i++) {
    // near the centre only every third, then every second crack has started
    const stride = i === 0 ? 3 : i < 3 ? 2 : 1;
    for (let k = 0; k < spokes; k += stride) {
      const n = Math.min(k + stride, spokes) % spokes;
      const mid = (ring: number) => { const m: [number, number][] = []; for (let q = k + 1; q < Math.min(k + stride, spokes); q++) m.push(node[ring][q]); return m; };
      const [a, b, c, d] = [node[i][k], node[i + 1][k], node[i + 1][n], node[i][n]];
      if (i === 0) cells.push([a, b, ...mid(1), c]);
      else if (stride === 1 && rnd() < 0.34) { if (rnd() < 0.5) cells.push([a, b, c], [a, c, d]); else cells.push([a, b, d], [b, c, d]); }
      else cells.push([a, b, ...mid(i + 1), c, d, ...mid(i).reverse()]);
    }
  }
  const pos: number[] = [], nor: number[] = [], cen: number[] = [], rim: number[] = [], rand: number[] = [];
  for (const poly of cells) {
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const r = [rnd(), rnd(), rnd()], th = 0.016 + rnd() * 0.016;
    const put = (x: number, y: number, z: number, n: number[], d: number) => {
      pos.push(x - cx, y - cy, z); nor.push(...n); cen.push(cx, cy); rim.push(d); rand.push(...r);
    };
    for (let k = 0; k < poly.length; k++) {
      let a = poly[k], b = poly[(k + 1) % poly.length];
      if ((a[0] - cx) * (b[1] - cy) - (a[1] - cy) * (b[0] - cx) < 0) [a, b] = [b, a];
      const ux = b[0] - a[0], uy = b[1] - a[1], len = Math.hypot(ux, uy) || 1;
      const n = [uy / len, -ux / len];
      const d = Math.abs((cx - a[0]) * n[0] + (cy - a[1]) * n[1]);
      put(cx, cy, 0, [0, 0, 1], d); put(a[0], a[1], 0, [0, 0, 1], 0); put(b[0], b[1], 0, [0, 0, 1], 0);
      put(cx, cy, -th, [0, 0, -1], d); put(b[0], b[1], -th, [0, 0, -1], 0); put(a[0], a[1], -th, [0, 0, -1], 0);
      const s = [n[0], n[1], 0];
      put(a[0], a[1], 0, s, 0); put(a[0], a[1], -th, s, 0); put(b[0], b[1], -th, s, 0);
      put(a[0], a[1], 0, s, 0); put(b[0], b[1], -th, s, 0); put(b[0], b[1], 0, s, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  const set = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  set("position", pos, 3); set("normal", nor, 3); set("aCen", cen, 2); set("aRim", rim, 1); set("aRand", rand, 3);
  return g;
}

export default function Opening({ tier }: { tier: Tier }) {
  const { size, invalidate } = useThree();
  const aspect = size.width / size.height;
  const quad = useRef<THREE.Mesh>(null!);
  const glass = useRef<THREE.Mesh>(null!);
  const frames = useRef<(ImageBitmap | undefined)[]>([]);
  const shown = useRef(-1);

  const { uniforms, video, frameTex } = useMemo(() => {
    const video = document.createElement("video");
    Object.assign(video, { src: DIR + "idle.mp4", muted: true, loop: true, playsInline: true, preload: "auto" });
    const vt = new THREE.VideoTexture(video);
    vt.colorSpace = THREE.SRGBColorSpace;
    const load = (f: string, mips = false) => {
      const t = new THREE.TextureLoader().load(DIR + f);
      t.colorSpace = THREE.SRGBColorSpace;
      t.generateMipmaps = mips;
      t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      return t;
    };
    const poster = load("poster.webp", true);
    const data = (f: string) => { const t = load(f); t.colorSpace = THREE.NoColorSpace; return t; };
    const frameTex = new THREE.Texture();
    frameTex.colorSpace = THREE.SRGBColorSpace;
    frameTex.generateMipmaps = false;
    frameTex.minFilter = THREE.LinearFilter;
    frameTex.flipY = false; // bitmaps are flipped while decoding
    const uniforms = {
      uVideo: { value: poster as THREE.Texture }, uFrame: { value: poster as THREE.Texture },
      uEyeTex: { value: load("eye.webp") }, uMatte: { value: data("poster-matte.webp") }, uDollyMatte: { value: data("dolly-matte.webp") },
      uName: { value: null as THREE.Texture | null }, uNameOn: { value: 1 }, uNameBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMatteAt: { value: 0 }, uStack: { value: 0 },
      uC: { value: new THREE.Vector2() }, uEyeS: { value: new THREE.Vector2() }, uPointer: { value: new THREE.Vector2() },
      uH: { value: 0.7 }, uAspect: { value: 1 }, uTime: { value: 0 }, uDolly: { value: 0 }, uIris: { value: 0 },
      uIrisR: { value: 0.1 }, uUseFrame: { value: 0 }, uLive: { value: 0 }, uCrack: { value: 0 }, uShatter: { value: 0 }, uScale: { value: 1 },
    };
    video.addEventListener("playing", () => { uniforms.uVideo.value = vt; uniforms.uLive.value = 1; }, { once: true });
    return { uniforms, video, frameTex };
  }, []);

  useEffect(() => {
    // A blocked autoplay just leaves the still portrait in place.
    video.play().catch(() => undefined);
    let alive = true;
    const step = tier === "low" ? 2 : 1;
    (async () => {
      const queue = Array.from({ length: Math.ceil(FRAMES / step) }, (_, i) => i * step);
      const worker = async () => {
        for (let i = queue.shift(); i !== undefined && alive; i = queue.shift()) {
          try {
            const blob = await (await fetch(`${DIR}dolly/${String(i).padStart(2, "0")}.webp`)).blob();
            frames.current[i] = await createImageBitmap(blob, { imageOrientation: "flipY", colorSpaceConversion: "none" });
          } catch {
            /* the zoom still works from the frames that did arrive */
          }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      invalidate();
    })();
    const held = frames.current;
    return () => {
      alive = false;
      video.pause();
      held.forEach((b) => b?.close());
      held.length = 0;
      shown.current = -1;
    };
  }, [video, tier, invalidate]);

  const stacked = aspect < STACK;
  useEffect(() => {
    const t = nameTexture(stacked);
    uniforms.uName.value = t;
    uniforms.uStack.value = stacked ? 1 : 0;
    return () => t.dispose();
  }, [stacked, uniforms]);

  const shards = useMemo(() => shardGeometry(aspect, tier === "low" ? 15 : 21), [aspect, tier]);
  useEffect(() => () => shards.dispose(), [shards]);

  const mats = useMemo(() => {
    const quadMat = new THREE.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 vS; uniform float uAspect; void main(){ vS=position.xy*vec2(uAspect,1.); gl_Position=vec4(position.xy,0.,1.); }`,
      fragmentShader: `varying vec2 vS; ${COMMON} ${PICTURE} void main(){ gl_FragColor=vec4(picture(vS),1.); ${OUTPUT} }`,
    });
    const shardMat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `
        attribute vec2 aCen; attribute float aRim; attribute vec3 aRand;
        uniform float uShatter,uCrack,uScale,uTime;
        varying vec2 vS; varying vec3 vN,vV; varying float vRim,vT,vFar; varying vec3 vR;
        mat3 rot(vec3 a,float t){ float c=cos(t),s=sin(t),o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
        void main(){
          vec2 away = aCen-vec2(.05,-.03); float d=length(away);
          float t = max(0., uShatter*1.55 - d*.3 - aRand.x*.12);
          vec3 axis = normalize(vec3(-away.y,away.x,0.)/(d+.02)+(aRand-.5)*1.3);
          mat3 R = rot(axis, t*(1.1+aRand.y*3.4) + uCrack*.012*(aRand.z-.5));
          vec3 p = R*position;
          vec3 c = vec3(aCen,0.);
          c.xy += away/(d+.14)*t*(.5+aRand.z*.95) + (aRand.xy-.5)*t*.35;
          c.z  += t*(.2+aRand.y*1.9)*(aRand.z>.4?1.:-.55) + t*t*.35;
          c.y  -= t*t*.12;
          vS = position.xy+aCen; vRim=aRim; vR=aRand; vT=t; vFar=d;
          vec4 mv = modelViewMatrix*vec4((c+p)*uScale,1.);
          vN = normalize(normalMatrix*(R*normal)); vV = -normalize(mv.xyz);
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vS; varying vec3 vN,vV; varying float vRim,vT,vFar; varying vec3 vR;
        uniform float uCrack,uShatter; ${COMMON} ${PICTURE}
        void main(){
          vec3 N = normalize(gl_FrontFacing?vN:-vN), V = normalize(vV);
          float reach = uCrack*uCrack*2.6;
          float cracked = smoothstep(reach,reach-.22,vFar);
          float free = smoothstep(.0,.3,vT);
          /* A cracked pane bends the picture a little, a loose shard bends it a lot. */
          vec2 bend = (vR.xy-.5)*.05*cracked + N.xy*.26*free;
          vec3 img = picture(vS*(1.+free*.05)+bend);
          float side = step(vRim,.00002);
          float fres = pow(1.-abs(dot(N,V)),3.);
          vec3 R = reflect(-V,N);
          vec3 env = studio(vec3(R.x,R.y,abs(R.z)));
          float glint = .25+1.5*pow(vnoise(vS*7.+vR.xy*3.),2.);
          float line = smoothstep(.0038,.0,vRim)*cracked*glint*(1.-side);
          float halo = smoothstep(.035,.0,vRim)*cracked*glint*(1.-side);
          float clear = smoothstep(.04,.85,vT);
          float a = mix(1., .05+.4*fres+side*.2, clear);
          vec3 c = img*mix(1.,.1,clear);
          c += env*(.008+fres*.55+.05*(1.-side))*free;
          c += (FIRE*line*1.3 + AMBER*halo*.16)*(1.-.5*clear);
          c *= 1.-.3*side; c += mix(EMBER,FIRE,pow(vnoise(vS*9.),2.))*side*.3*free;
          c = mix(c, 1.-exp(-c*1.2), free);
          float gone = 1.-smoothstep(.85,1.,uShatter);
          gl_FragColor = vec4(c*gone, a*gone);
          ${OUTPUT}
        }`,
    });
    return { quadMat, shardMat };
  }, [uniforms]);
  useEffect(() => () => { mats.quadMat.dispose(); mats.shardMat.dispose(); }, [mats]);

  useFrame((state, dt) => {
    const u = uniforms;
    u.uTime.value += Math.min(dt, 0.05);
    const active = rig.shatter < 1;
    quad.current.visible = rig.crack <= 0;
    glass.current.visible = rig.crack > 0 && active;
    if (!active) {
      if (!video.paused) video.pause();
      return;
    }
    if (rig.dolly === 0 && video.paused) video.play().catch(() => undefined);

    const d = rig.dolly;
    if (d > 0) {
      const want = Math.round(d * (FRAMES - 1));
      let pick = want;
      while (pick >= 0 && !frames.current[pick]) pick--;
      if (pick < 0) pick = frames.current.findIndex(Boolean);
      const bmp = frames.current[pick];
      if (bmp && shown.current !== pick) {
        shown.current = pick;
        frameTex.image = bmp;
        frameTex.needsUpdate = true;
        u.uFrame.value = frameTex;
      }
    }
    u.uUseFrame.value = THREE.MathUtils.smoothstep(d, 0, 0.07);

    const a = aspect;
    const [eu, ev] = eyeAt(d);
    const idleH = idleHeight(a);
    const cover = Math.max(1.06, (a * 1.24) / PIC_ASPECT);
    const H = Math.exp(THREE.MathUtils.lerp(Math.log(idleH), Math.log(cover), Math.pow(d, 0.85)));
    const irisBase = 0.0715 * 2 * H * PIC_ASPECT;
    const target = Math.hypot(Math.max(a, 0.8), 1) * 0.78;
    const k = rig.iris;
    const zoom = Math.exp(Math.log(target / irisBase) * k);
    const h = H * zoom;
    // the eye drifts to the centre of the screen while everything grows around it
    // centred on the head, not on the film
    const idleC = [(a < STACK ? -0.03 : -0.075) * idleH * PIC_ASPECT, a < STACK ? 0.075 : 0.1];
    const swell = Math.pow(H / idleH, 0.75);
    if (a < STACK) u.uNameBox.value.set(-rig.pointer.x * 0.01, 0.06 + idleH * 1.2 * swell, a * 0.93 * swell, a * 0.93 * 0.625 * swell);
    else {
      const w = Math.min(a * 0.94, 2.1);
      u.uNameBox.value.set(-rig.pointer.x * 0.02, idleC[1] + idleH * 0.34 * swell, w * swell, w * 0.15625 * swell);
    }
    u.uNameOn.value = 1 - THREE.MathUtils.smoothstep(d, 0.12, 0.42);
    u.uMatteAt.value = (d * (FRAMES - 1)) / 2;
    const ex0 = idleC[0] + (eu * 2 - 1) * H * PIC_ASPECT, ey0 = idleC[1] + (1 - ev * 2) * H;
    const s = THREE.MathUtils.smootherstep(d, 0, 0.9);
    const px = rig.pointer.x, py = rig.pointer.y;
    const ex = ex0 * (1 - s) + px * 0.006, ey = ey0 * (1 - s) + py * 0.006;
    u.uEyeS.value.set(ex, ey);
    u.uC.value.set(ex - (eu * 2 - 1) * h * PIC_ASPECT, ey - (1 - ev * 2) * h);
    u.uH.value = h;
    u.uIrisR.value = irisBase * zoom;
    u.uAspect.value = a;
    u.uDolly.value = d;
    u.uIris.value = k;
    u.uCrack.value = rig.crack;
    u.uShatter.value = rig.shatter;
    u.uPointer.value.set(px, py);
    const cam = state.camera as THREE.PerspectiveCamera;
    u.uScale.value = 4 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  });

  return (
    <>
      <mesh ref={quad} frustumCulled={false} renderOrder={-10} material={mats.quadMat}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <mesh ref={glass} frustumCulled={false} renderOrder={50} geometry={shards} material={mats.shardMat} />
    </>
  );
}
