import { GeometryEpsilon, PolyBool, type Polygon, type Vec2, type Vec6 } from "@polybool/polybool";

type PathPoint = Vec2 | Vec6;

function clonePoint(point: PathPoint): PathPoint {
  if (point.length === 2) {
    const [x, y] = point;
    return [x, y] as Vec2;
  }
  const [c1x, c1y, c2x, c2y, x, y] = point;
  return [c1x, c1y, c2x, c2y, x, y] as Vec6;
}

export function clonePolygon(polygon: Polygon): Polygon {
  return {
    inverted: polygon.inverted,
    regions: polygon.regions.map((region) => region.map(clonePoint)),
  };
}

export function translatePolygon(polygon: Polygon, dx: number, dy: number): Polygon {
  return {
    inverted: polygon.inverted,
    regions: polygon.regions.map((region) =>
      region.map((point) => {
        if (point.length === 2) {
          const [x, y] = point;
          return [x + dx, y + dy] as Vec2;
        }
        const [c1x, c1y, c2x, c2y, x, y] = point;
        return [
          c1x + dx,
          c1y + dy,
          c2x + dx,
          c2y + dy,
          x + dx,
          y + dy,
        ] as Vec6;
      }),
    ),
  };
}

export function polygonToPath(polygon: Polygon): string {
  return polygon.regions
    .map((region) => {
      if (region.length === 0) {
        return "";
      }
      const last = region[region.length - 1];
      const startX = last[last.length - 2];
      const startY = last[last.length - 1];
      let d = `M ${startX} ${startY}`;
      for (const point of region) {
        if (point.length === 2) {
          const [x, y] = point;
          d += ` L ${x} ${y}`;
        } else {
          const [c1x, c1y, c2x, c2y, x, y] = point;
          d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${x} ${y}`;
        }
      }
      return `${d} Z`;
    })
    .join(" ");
}

export function formatPoint(x: number, y: number): string {
  return `${x.toFixed(1)}, ${y.toFixed(1)}`;
}

export type BooleanOperation = "union" | "intersect" | "difference" | "xor";

export interface BooleanCombineResult {
  polygon: Polygon | null;
  epsilon: number | null;
  error: Error | null;
}

const EPSILON_SEQUENCE = [1e-10, 1e-9, 1e-8, 1e-7, 5e-7, 1e-6];

type OperationExecutor = (pb: PolyBool, a: Polygon, b: Polygon) => Polygon;

const EXECUTORS: Record<BooleanOperation, OperationExecutor> = {
  union: (pb, a, b) => pb.union(a, b),
  intersect: (pb, a, b) => pb.intersect(a, b),
  difference: (pb, a, b) => pb.difference(a, b),
  xor: (pb, a, b) => pb.xor(a, b),
};

export function combinePolygons(
  polygons: Polygon[],
  operation: BooleanOperation,
): BooleanCombineResult {
  if (polygons.length === 0) {
    return { polygon: null, epsilon: null, error: null };
  }

  let lastError: Error | null = null;

  for (const epsilon of EPSILON_SEQUENCE) {
    try {
      const pb = new PolyBool(new GeometryEpsilon(epsilon));
      let accumulator = clonePolygon(polygons[0]);
      for (let i = 1; i < polygons.length; i += 1) {
        const next = polygons[i];
        accumulator = EXECUTORS[operation](pb, accumulator, next);
      }
      return { polygon: clonePolygon(accumulator), epsilon, error: null };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }
  }

  return { polygon: null, epsilon: null, error: lastError };
}
