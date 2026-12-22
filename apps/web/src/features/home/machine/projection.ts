export type Point3 = readonly [number, number, number];
export type Plane = readonly [number, number];

export interface Projection {
  origin: Plane;
  scale: number;
  azimuth: number;
  elevation: number;
}

const RADIANS = Math.PI / 180;
const UNIT = Math.sqrt(1.6);

function camera({ scale, azimuth, elevation }: Projection) {
  const a = azimuth * RADIANS;
  const e = elevation * RADIANS;
  return { sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e), k: scale * UNIT };
}

export function iso([x, y, z]: Point3, projection: Projection): Plane {
  const { sinA, cosA, sinE, cosE, k } = camera(projection);
  return [
    projection.origin[0] + (x * sinA - y * cosA) * k,
    projection.origin[1] + ((x * cosA + y * sinA) * sinE - z * cosE) * k,
  ];
}

const fine = (value: number): number => Math.round(value * 100) / 100;
const tenth = (value: number): string => {
  const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
  return text === "-0" ? "0" : text;
};

export function offsetAlong(projection: Projection, by: Point3): Plane {
  const origin = iso([0, 0, 0], projection);
  const moved = iso(by, projection);
  return [fine(moved[0] - origin[0]), fine(moved[1] - origin[1])];
}

export function translateAlong(projection: Projection, by: Point3): string {
  const [x, y] = offsetAlong(projection, by);
  return `translate(${x} ${y})`;
}

export function lineOnTop(from: Plane, to: Plane, z: number, projection: Projection): string {
  const [a, b] = [iso([from[0], from[1], z], projection), iso([to[0], to[1], z], projection)];
  return `M${tenth(a[0])} ${tenth(a[1])}L${tenth(b[0])} ${tenth(b[1])}`;
}
