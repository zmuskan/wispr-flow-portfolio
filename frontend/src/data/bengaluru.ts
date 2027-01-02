import rows from "./bengaluru.json";

/** Kilometres from the centre of the plate to world units. */
const SCALE = 0.142;
const RADIUS = 2.3;

export interface Locality { name: string; x: number; z: number; listings: number; rent: number }

/** Localities that fall on the plate, busiest first. A few on the far outskirts do not. */
export const LOCALITIES: Locality[] = (rows as [string, number, number, number, number][])
  .map(([name, x, z, listings, rent]) => ({ name, x: x * SCALE, z: z * SCALE, listings, rent }))
  .filter((l) => Math.hypot(l.x, l.z) < RADIUS);
