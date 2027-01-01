import type { Slug } from "@/data/projects";

/** World-space plan of the journey. The visitor only ever travels towards -z. */
export const BRAIN = { z: -7.2, scale: 1.5, seam: -0.11, gap: 0.5 };
export const HALL = { start: -14, end: -78, half: 3.1, height: 5.4, floor: -1.7 };

export interface Stop {
  id: "mind" | Slug | "way-out";
  label: string;
  z: number;
  side: -1 | 0 | 1;
}
export const STOPS: Stop[] = [
  { id: "mind", label: "The mind", z: BRAIN.z, side: 0 },
  { id: "nivaas", label: "NIVAAS", z: -26, side: -1 },
  { id: "ansme", label: "ANSME", z: -39, side: 1 },
  { id: "specora", label: "SPECORA", z: -52, side: -1 },
  { id: "kal-kar", label: "KAL-KAR", z: -65, side: 1 },
  { id: "way-out", label: "The way out", z: -76, side: 0 },
];
/** Centre of a project's world, off to the side of the hall. */
export const ALCOVE = { x: 6.0, halfWidth: 2.5 };
export const worldOrigin = (s: Stop): [number, number, number] => [s.side * ALCOVE.x, HALL.floor, s.z];
