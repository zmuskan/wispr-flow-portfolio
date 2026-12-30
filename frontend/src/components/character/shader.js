export const VERT = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

// maps: r = follows the head, g = depth, b = eye opening
export const FRAG = `
precision highp float;
varying vec2 uv;
uniform sampler2D art, maps, eyes;
uniform vec2 head, gaze;
uniform float blink, time;

const vec2 PIVOT = vec2(0.46, 0.47);
const vec4 PATCH = vec4(0.419355, 0.160944, 0.591398, 0.246781);

vec4 over(vec4 base, vec4 top, float a) { return mix(base, top, a); }

float disc(vec2 p, vec2 c, float r) {
  return 1.0 - smoothstep(r - 0.0014, r + 0.0008, length(p - c));
}

void main() {
  // Broad motion uses the smooth maps at the output position; it is small enough
  // that the difference from an exact inverse is under a pixel.
  vec3 m = texture2D(maps, uv).rgb;
  float breathe = sin(time * 1.35);

  vec2 q = uv - PIVOT;
  float a = head.x * 0.022 * m.r;
  q = vec2(q.x * cos(a) + q.y * sin(a), -q.x * sin(a) + q.y * cos(a));
  vec2 src = q + PIVOT;
  src -= head * vec2(0.0045, 0.0035) * m.r;                         // lean
  src -= head * vec2(0.026, 0.015) * (m.g - 0.52) * m.r;            // turn: near moves more than far
  src -= vec2(head.x, 0.0) * 0.004 * (m.g - 0.45) * (1.0 - m.r);    // the desk shifts a little too
  float chest = smoothstep(0.86, 0.45, uv.y) * smoothstep(0.80, 0.62, m.g);
  src.y += breathe * 0.0017 * chest;

  float open = texture2D(maps, src).b;
  vec4 col = texture2D(art, src);

  if (open > 0.004) {
    vec4 white = texture2D(eyes, (src - PATCH.xy) / (PATCH.zw - PATCH.xy));
    vec2 from = src - gaze;
    float iris = max(disc(from, vec2(0.544086, 0.213519), 0.0102), disc(from, vec2(0.453441, 0.188841), 0.0091));
    vec4 eye = over(white, texture2D(art, from), iris);
    // upper lid shadow keeps the eye seated in the socket
    float roof = texture2D(maps, src - vec2(0.0, 0.0042)).b;
    eye.rgb *= mix(0.62, 1.0, smoothstep(0.1, 0.95, roof));
    col = mix(col, vec4(eye.rgb, 1.0), open);
    vec4 lid = texture2D(art, src - vec2(0.0, 0.0165));
    float shut = smoothstep(0.0, 1.0, blink * 1.35);
    col = mix(col, lid, open * shut);
  }

  // Lamp light that slides over the volumes as she turns.
  float e = 0.012;
  vec2 n = vec2(texture2D(maps, src + vec2(e, 0.0)).g - texture2D(maps, src - vec2(e, 0.0)).g,
                texture2D(maps, src + vec2(0.0, e)).g - texture2D(maps, src - vec2(0.0, e)).g);
  float lit = clamp(dot(n, vec2(-0.55 - head.x * 0.6, 0.35)) * 1.6, -0.12, 0.16);
  col.rgb *= 1.0 + lit * vec3(1.1, 0.8, 0.6) + 0.012 * sin(time * 2.3 + sin(time * 5.1));
  gl_FragColor = col;
}`;
