import type { Plane, Point3, Projection } from "./projection";

export const PROJECTION: Projection = {
  origin: [511.1024409666772, 324.25320816368014],
  scale: 1.3354300811382094,
  azimuth: 62,
  elevation: 28,
};

export const MOTION = {
  cardStart: [-132, -34, 104.4] as Point3,
  cardLift: [-132, -34, 122] as Point3,
  cardOver: [-51, -37, 58] as Point3,
  cardSeat: [-51, -37, 25] as Point3,
  gateLift: 32,
  shuttleHome: 142,
  shuttleAway: -160,
  scrollPeriod: 114.4,
  dial: [169, -35] as Plane,
  dialR: 15,
  dialTop: 110.15,
} as const;
