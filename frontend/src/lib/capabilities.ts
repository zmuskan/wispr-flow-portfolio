export type Tier = "high" | "low";

let cached: boolean | undefined;

export function hasWebGL(): boolean {
  if (cached !== undefined) return cached;
  if (new URLSearchParams(location.search).has("nowebgl")) return (cached = false);
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    cached = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

export const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A first guess. The renderer lowers it again if frames turn out slow. */
export function guessTier(): Tier {
  const asked = new URLSearchParams(location.search).get("q");
  if (asked === "high" || asked === "low") return asked;
  const touch = matchMedia("(pointer: coarse)").matches;
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  return touch || memory < 4 || (navigator.hardwareConcurrency ?? 8) < 4 ? "low" : "high";
}
