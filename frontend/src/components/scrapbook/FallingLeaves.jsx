import { useReducedMotion } from "framer-motion";

// left %, size px, delay s, duration s, rotation deg
const LEAVES = [
  [8, 18, 0, 22, 18],
  [31, 15, 7, 26, -20],
  [57, 20, 3, 24, 30],
  [79, 16, 11, 21, -14],
  [94, 19, 5, 27, 12],
];

export default function FallingLeaves() {
  if (useReducedMotion()) return null;
  return (
    <div className="leaf-layer" aria-hidden="true">
      {LEAVES.map(([left, size, delay, duration, rot]) => (
        <span
          key={left}
          className="leaf"
          style={{ left: `${left}%`, width: size, height: size * 1.38, animationDelay: `${delay}s`, animationDuration: `${duration}s`, "--leaf-rotation": `${rot}deg` }}
        />
      ))}
    </div>
  );
}
