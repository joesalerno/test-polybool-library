import { PolyBool, type Polygon, type Vec2, type Vec6 } from "@polybool/polybool";

type RegionPoint = Vec2 | Vec6;

export interface DemoShapeConfig {
  id: string;
  label: string;
  color: string;
  initialOffset: { x: number; y: number };
  polygon: Polygon;
}

export interface DemoScene {
  id: string;
  label: string;
  description: string;
  shapes: DemoShapeConfig[];
}

const KAPPA = 0.5522847498307936;

function buildPolygon(points: RegionPoint[]): Polygon {
  return {
    inverted: false,
    regions: [points],
  };
}

function createCirclePolygon(radius: number): Polygon {
  const r = radius;
  const c = KAPPA * r;
  const region: RegionPoint[] = [
    [r, c, c, r, 0, r],
    [-c, r, -r, c, -r, 0],
    [-r, -c, -c, -r, 0, -r],
    [c, -r, r, -c, r, 0],
  ];
  return buildPolygon(region);
}

function createRectangle(width: number, height: number): Polygon {
  const hw = width / 2;
  const hh = height / 2;
  const region: RegionPoint[] = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];
  return buildPolygon(region);
}

function createStar(points: number, outerRadius: number, innerRadius: number): Polygon {
  const region: RegionPoint[] = [];
  const steps = points * 2;
  const startAngle = -Math.PI / 2;
  for (let i = 0; i < steps; i += 1) {
    const angle = startAngle + (i * Math.PI) / points;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    region.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  return buildPolygon(region);
}

function createGear(teeth: number, outerRadius: number, innerRadius: number): Polygon {
  const region: RegionPoint[] = [];
  const startAngle = -Math.PI / 2;
  const step = (2 * Math.PI) / (teeth * 2);
  for (let i = 0; i < teeth * 2; i += 1) {
    const angle = startAngle + step * i;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    region.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  return buildPolygon(region);
}

function createDegenerateRibbon(): Polygon {
  const region: RegionPoint[] = [
    [-140, -60],
    [140, -60],
    [140, -60],
    [100, -20],
    [160, 0],
    [160, 0],
    [60, 60],
    [60, 120],
    [40, 140],
    [-160, 140],
    [-120, 40],
    [-200, 40],
    [-200, 20],
    [-120, 20],
  ];
  return buildPolygon(region);
}

function createSpiralPocket(): Polygon {
  const pb = new PolyBool();
  const shape = pb.shape();
  shape.beginPath();
  shape.moveTo(0, -120);
  shape.bezierCurveTo(90, -120, 120, -60, 120, -10);
  shape.bezierCurveTo(120, 50, 60, 90, 0, 120);
  shape.bezierCurveTo(-80, 160, -120, 80, -60, 40);
  shape.bezierCurveTo(10, 0, 60, -20, 20, 20);
  shape.bezierCurveTo(-20, 60, -40, 80, 0, 100);
  shape.closePath();
  return pb.polygon({ shape, inverted: false });
}

function createDonutPolygon(outerRadius: number, innerRadius: number): Polygon {
  const pb = new PolyBool();
  const outer = createCirclePolygon(outerRadius);
  const inner = createCirclePolygon(innerRadius);
  return pb.difference(outer, inner);
}

const donut = createDonutPolygon(120, 60);
const rect = createRectangle(220, 160);
const star = createStar(5, 140, 55);
const gear = createGear(8, 150, 90);
const ribbon = createDegenerateRibbon();
const spiral = createSpiralPocket();

export const scenes: DemoScene[] = [
  {
    id: "arcs",
    label: "Circular arcs",
    description:
      "Drag the shapes to see how smooth circular arcs interact with polygonal geometry. The blue disc uses cubic Bézier arcs.",
    shapes: [
      {
        id: "donut",
        label: "Donut",
        color: "#2563eb",
        initialOffset: { x: 280, y: 260 },
        polygon: donut,
      },
      {
        id: "rect",
        label: "Rectangle",
        color: "#f97316",
        initialOffset: { x: 460, y: 200 },
        polygon: rect,
      },
    ],
  },
  {
    id: "complex",
    label: "Complex polygons",
    description:
      "Concave shapes and polygons with many reflex vertices highlight PolyBool's handling of complex intersections.",
    shapes: [
      {
        id: "star",
        label: "Star",
        color: "#16a34a",
        initialOffset: { x: 280, y: 260 },
        polygon: star,
      },
      {
        id: "gear",
        label: "Gear",
        color: "#9333ea",
        initialOffset: { x: 480, y: 240 },
        polygon: gear,
      },
    ],
  },
  {
    id: "degenerate",
    label: "Degeneracies",
    description:
      "Zero-length edges and doubled-back segments create degeneracies that PolyBool resolves during boolean operations.",
    shapes: [
      {
        id: "ribbon",
        label: "Ribbon",
        color: "#ef4444",
        initialOffset: { x: 320, y: 280 },
        polygon: ribbon,
      },
      {
        id: "spiral",
        label: "Spiral",
        color: "#0ea5e9",
        initialOffset: { x: 520, y: 240 },
        polygon: spiral,
      },
    ],
  },
];
