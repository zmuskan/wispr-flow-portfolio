import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { afterLoad } from "@/lib/afterLoad";
import { FRAG, VERT } from "./shader";
import "./DeskCharacter.css";

const ART = "/assets/character/zaiba-desk.webp";
const MAPS = "/assets/character/zaiba-maps.png";
const EYES = "/assets/character/zaiba-eyes.webp";

// Where the irises sit in the artwork (she is looking up and to the left), and how
// far they may travel before the lids would look wrong.
const FACE = { x: 0.48, y: 0.24 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const load = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

function compile(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function texture(gl, unit, img) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
}

function setup(canvas, art, maps, eyes) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  texture(gl, 0, art);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  texture(gl, 1, maps);
  texture(gl, 2, eyes);
  const u = {};
  ["art", "maps", "eyes", "head", "gaze", "blink", "time"].forEach((n) => {
    u[n] = gl.getUniformLocation(program, n);
  });
  gl.uniform1i(u.art, 0);
  gl.uniform1i(u.maps, 1);
  gl.uniform1i(u.eyes, 2);
  return { gl, u };
}

/**
 * The girl at the desk. A flat render plus a depth map, drawn as one small WebGL
 * quad: her head turns, her eyes settle on things, she blinks and breathes.
 * Without WebGL, or with reduced motion, the same artwork is shown as an image.
 */
export default function DeskCharacter({ className = "", alt }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const reduced = useReducedMotion();
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (reduced) {
      setLive(false);
      return undefined;
    }
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    let stopped = false;
    let raf = 0;
    let scene = null;
    let visible = true;

    // state: where she is looking, eased; where she wants to look; blink timer
    const cur = { hx: 0, hy: 0, gx: 0, gy: 0 };
    const want = { x: 0, y: 0 };
    let lastPointer = -1e9;
    let nextGlance = 1800;
    let nextBlink = 2600;
    let blinkStart = -1;
    let last = 0;

    const onPointer = (e) => {
      if (e.pointerType === "touch") return;
      const r = wrap.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width * FACE.x);
      const dy = e.clientY - (r.top + r.height * FACE.y);
      // Ignore small jitters so her attention settles rather than tracks.
      want.x = Math.tanh(dx / 420);
      want.y = Math.tanh(dy / 360);
      lastPointer = performance.now();
    };

    const size = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      scene?.gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden || now - last < 30) return;
      const dt = Math.min(now - last, 80) / 1000;
      last = now;

      // Nobody moving the mouse: she drifts back to her own thoughts.
      if (now - lastPointer > 3200 && now > nextGlance) {
        const thoughts = [[-0.85, -0.7], [-0.85, -0.7], [-0.3, 0.15], [-0.95, 0.1], [0.2, -0.2]];
        [want.x, want.y] = thoughts[Math.floor(Math.random() * thoughts.length)];
        nextGlance = now + 2600 + Math.random() * 3200;
      }
      // Eyes arrive first, the head follows late and only part of the way.
      const eye = 1 - Math.exp(-dt * 9);
      const head = 1 - Math.exp(-dt * 2.1);
      cur.gx += (want.x - cur.gx) * eye;
      cur.gy += (want.y - cur.gy) * eye;
      cur.hx += (want.x - cur.hx) * head;
      cur.hy += (want.y - cur.hy) * head;

      if (now > nextBlink) {
        blinkStart = now;
        nextBlink = now + 2600 + Math.random() * 3800;
      }
      const b = (now - blinkStart) / 190;
      const blink = blinkStart > 0 && b < 1 ? Math.sin(Math.PI * b) : 0;

      const { gl, u } = scene;
      gl.uniform2f(u.head, cur.hx, cur.hy);
      // Rest pose is up-left, so travel is measured from there.
      gl.uniform2f(u.gaze, clamp((cur.gx + 0.85) * 0.0066, -0.0004, 0.0112), clamp((cur.gy + 0.7) * 0.0026, -0.0005, 0.0034));
      gl.uniform1f(u.blink, blink);
      gl.uniform1f(u.time, now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    const ro = new ResizeObserver(size);

    // The picture is enough for first paint; bring her to life once the page has settled.
    const cancel = afterLoad(() => Promise.all([load(ART), load(MAPS), load(EYES)])
      .then((imgs) => {
        if (stopped) return;
        scene = setup(canvas, ...imgs);
        if (!scene) return;
        size();
        io.observe(wrap);
        ro.observe(wrap);
        window.addEventListener("pointermove", onPointer, { passive: true });
        raf = requestAnimationFrame(frame);
        setLive(true);
      })
      .catch(() => {}));

    const lost = (e) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      setLive(false);
    };
    canvas.addEventListener("webglcontextlost", lost);

    return () => {
      stopped = true;
      cancel();
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("webglcontextlost", lost);
    };
  }, [reduced]);

  return (
    <div ref={wrapRef} className={`desk-character ${live ? "is-live" : ""} ${className}`} data-testid="desk-character">
      <img src={ART} alt={alt} width="930" height="932" fetchPriority="low" />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
