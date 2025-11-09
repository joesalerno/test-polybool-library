import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { Polygon } from "@polybool/polybool";
import {
  clonePolygon,
  combinePolygons,
  polygonToPath,
  translatePolygon,
  type BooleanCombineResult,
  type BooleanOperation,
} from "./polyUtils";
import { scenes, type DemoScene } from "./scenes";
import "./App.css";

type DragState = {
  shapeId: string;
  pointerId: number;
  origin: { x: number; y: number };
  baseline: { x: number; y: number };
};

type ShapePositionMap = Record<string, { x: number; y: number }>;

type SceneShape = (typeof scenes)[number]["shapes"][number];

type PositionedShape = SceneShape & { translated: Polygon };

const operations: Array<{ id: BooleanOperation; label: string; hint: string }> = [
  { id: "union", label: "Union", hint: "Combine both outlines" },
  { id: "intersect", label: "Intersection", hint: "Keep the overlap" },
  { id: "difference", label: "Difference", hint: "Subtract shape B from A" },
  { id: "xor", label: "XOR", hint: "One shape or the other, but not both" },
];

function createInitialPositions(scene: DemoScene): ShapePositionMap {
  return Object.fromEntries(
    scene.shapes.map((shape) => [shape.id, { ...shape.initialOffset }]),
  );
}

function getSvgPoint(
  evt: ReactPointerEvent,
  svgElement: SVGSVGElement,
): { x: number; y: number } {
  const ctm = svgElement.getScreenCTM();
  if (!ctm) {
    return { x: evt.clientX, y: evt.clientY };
  }
  const point = svgElement.createSVGPoint();
  point.x = evt.clientX;
  point.y = evt.clientY;
  const transformed = point.matrixTransform(ctm.inverse());
  return { x: transformed.x, y: transformed.y };
}

export default function App() {
  const [sceneId, setSceneId] = useState<string>(scenes[0].id);
  const [operation, setOperation] = useState<BooleanOperation>("union");
  const [drag, setDrag] = useState<DragState | null>(null);

  const scene = useMemo(
    () => scenes.find((item) => item.id === sceneId) ?? scenes[0],
    [sceneId],
  );

  const [positions, setPositions] = useState<ShapePositionMap>(
    () => createInitialPositions(scene),
  );

  useEffect(() => {
    setPositions(createInitialPositions(scene));
    setDrag(null);
  }, [scene]);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const positionedShapes = useMemo<PositionedShape[]>(() => {
    return scene.shapes.map((shape) => {
      const offset = positions[shape.id] ?? shape.initialOffset;
      const translated = translatePolygon(shape.polygon, offset.x, offset.y);
      return { ...shape, translated };
    });
  }, [scene, positions]);

  const combination = useMemo<BooleanCombineResult>(() => {
    const polygons = positionedShapes.map((shape) => clonePolygon(shape.translated));
    return combinePolygons(polygons, operation);
  }, [positionedShapes, operation]);

  const resultPolygon = combination.polygon;

  const resultStats = useMemo(() => {
    if (!resultPolygon) {
      return { regions: 0, vertices: 0 };
    }
    const regions = resultPolygon.regions.length;
    const vertices = resultPolygon.regions.reduce(
      (count, region) => count + region.length,
      0,
    );
    return { regions, vertices };
  }, [resultPolygon]);

  const handlePointerDown = (shape: SceneShape) =>
    (event: ReactPointerEvent<SVGPathElement>) => {
      event.preventDefault();
      event.stopPropagation();
      const svgElement = svgRef.current;
      if (!svgElement) {
        return;
      }
      const pointer = getSvgPoint(event, svgElement);
      const baseline = positions[shape.id] ?? shape.initialOffset;
      svgElement.setPointerCapture(event.pointerId);
      setDrag({
        shapeId: shape.id,
        pointerId: event.pointerId,
        origin: pointer,
        baseline,
      });
    };

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    const svgElement = svgRef.current;
    if (!svgElement) {
      return;
    }
    const pointer = getSvgPoint(event, svgElement);
    const deltaX = pointer.x - drag.origin.x;
    const deltaY = pointer.y - drag.origin.y;
    setPositions((prev) => ({
      ...prev,
      [drag.shapeId]: {
        x: drag.baseline.x + deltaX,
        y: drag.baseline.y + deltaY,
      },
    }));
  };

  const endDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) {
      return;
    }
    const svgElement = svgRef.current;
    if (svgElement?.hasPointerCapture(event.pointerId)) {
      svgElement.releasePointerCapture(event.pointerId);
    }
    setDrag(null);
  };

  const handleReset = () => {
    setPositions(createInitialPositions(scene));
    setDrag(null);
  };

  return (
    <div className="app">
      <aside className="panel" aria-label="Controls">
        <header className="panel__header">
          <h1>PolyBool Interactive Demo</h1>
          <p>
            Explore boolean operations between draggable shapes. Each scene uses
            different geometry constructed with PolyBool&apos;s path API.
          </p>
        </header>
        <section className="panel__section" aria-labelledby="scene-heading">
          <div className="panel__section-title" id="scene-heading">
            Scene
          </div>
          <div className="panel__scene-list">
            {scenes.map((item) => (
              <button
                key={item.id}
                type="button"
                className={
                  item.id === scene.id
                    ? "panel__toggle panel__toggle--active"
                    : "panel__toggle"
                }
                onClick={() => setSceneId(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="panel__hint">{scene.description}</p>
        </section>
        <section className="panel__section" aria-labelledby="operation-heading">
          <div className="panel__section-title" id="operation-heading">
            Operation
          </div>
          <div className="panel__operations">
            {operations.map((op) => (
              <button
                key={op.id}
                type="button"
                className={
                  op.id === operation
                    ? "panel__chip panel__chip--active"
                    : "panel__chip"
                }
                onClick={() => setOperation(op.id)}
              >
                <span className="panel__chip-label">{op.label}</span>
                <span className="panel__chip-hint">{op.hint}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="panel__section" aria-labelledby="legend-heading">
          <div className="panel__section-title" id="legend-heading">
            Shapes in play
          </div>
          <ul className="panel__shape-list">
            {positionedShapes.map((shape) => {
              const pos = positions[shape.id] ?? shape.initialOffset;
              return (
                <li key={shape.id} className="panel__shape-item">
                  <span
                    className="panel__shape-swatch"
                    style={{ backgroundColor: shape.color }}
                  />
                  <div>
                    <div className="panel__shape-label">{shape.label}</div>
                    <div className="panel__shape-position">
                      ({pos.x.toFixed(0)}, {pos.y.toFixed(0)})
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="panel__stats">
            <div>
              Result regions
              <span className="panel__stat-value">{resultStats.regions}</span>
            </div>
            <div>
              Result vertices
              <span className="panel__stat-value">{resultStats.vertices}</span>
            </div>
          </div>
          {combination.error && (
            <div className="panel__alert panel__alert--error">
              {combination.error.message}
            </div>
          )}
          {!combination.error && combination.epsilon &&
            combination.epsilon > 1e-10 && (
              <div className="panel__alert panel__alert--info">
                Stability epsilon tuned to {combination.epsilon.toExponential(1)}
              </div>
            )}
          <button type="button" className="panel__reset" onClick={handleReset}>
            Reset positions
          </button>
        </section>
      </aside>
      <main className="stage" aria-label="Workspace">
        <svg
          ref={svgRef}
          className="stage__svg"
          viewBox="0 0 960 640"
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={(event) => {
            if (drag) {
              endDrag(event);
            }
          }}
          role="img"
          aria-labelledby="svg-title svg-desc"
        >
          <title id="svg-title">Boolean result</title>
          <desc id="svg-desc">
            Drag shapes to see the resulting polygon after applying the selected
            boolean operation.
          </desc>
          <rect className="stage__grid" x="0" y="0" width="960" height="640" />
          <g className="stage__grid-lines" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, index) => {
              const x = (index + 1) * 96;
              return <line key={`v-${index}`} x1={x} y1={0} x2={x} y2={640} />;
            })}
            {Array.from({ length: 6 }).map((_, index) => {
              const y = (index + 1) * 96;
              return <line key={`h-${index}`} x1={0} y1={y} x2={960} y2={y} />;
            })}
          </g>
          {resultPolygon && (
            <path
              d={polygonToPath(resultPolygon)}
              className="stage__result"
              pointerEvents="none"
            />
          )}
          {positionedShapes.map((shape) => (
            <path
              key={shape.id}
              d={polygonToPath(shape.translated)}
              className={
                drag?.shapeId === shape.id
                  ? "stage__shape stage__shape--dragging"
                  : "stage__shape"
              }
              style={{
                fill: shape.color,
              }}
              onPointerDown={handlePointerDown(shape)}
            >
              <title>{shape.label}</title>
            </path>
          ))}
        </svg>
      </main>
    </div>
  );
}
