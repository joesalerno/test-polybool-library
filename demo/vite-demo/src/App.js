import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from "react";
import { clonePolygon, combinePolygons, polygonToPath, translatePolygon, } from "./polyUtils";
import { scenes } from "./scenes";
import "./App.css";
const operations = [
    { id: "union", label: "Union", hint: "Combine both outlines" },
    { id: "intersect", label: "Intersection", hint: "Keep the overlap" },
    { id: "difference", label: "Difference", hint: "Subtract shape B from A" },
    { id: "xor", label: "XOR", hint: "One shape or the other, but not both" },
];
function createInitialPositions(scene) {
    return Object.fromEntries(scene.shapes.map((shape) => [shape.id, { ...shape.initialOffset }]));
}
function getSvgPoint(evt, svgElement) {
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
    const [sceneId, setSceneId] = useState(scenes[0].id);
    const [operation, setOperation] = useState("union");
    const [drag, setDrag] = useState(null);
    const scene = useMemo(() => scenes.find((item) => item.id === sceneId) ?? scenes[0], [sceneId]);
    const [positions, setPositions] = useState(() => createInitialPositions(scene));
    useEffect(() => {
        setPositions(createInitialPositions(scene));
        setDrag(null);
    }, [scene]);
    const svgRef = useRef(null);
    const positionedShapes = useMemo(() => {
        return scene.shapes.map((shape) => {
            const offset = positions[shape.id] ?? shape.initialOffset;
            const translated = translatePolygon(shape.polygon, offset.x, offset.y);
            return { ...shape, translated };
        });
    }, [scene, positions]);
    const combination = useMemo(() => {
        const polygons = positionedShapes.map((shape) => clonePolygon(shape.translated));
        return combinePolygons(polygons, operation);
    }, [positionedShapes, operation]);
    const resultPolygon = combination.polygon;
    const resultStats = useMemo(() => {
        if (!resultPolygon) {
            return { regions: 0, vertices: 0 };
        }
        const regions = resultPolygon.regions.length;
        const vertices = resultPolygon.regions.reduce((count, region) => count + region.length, 0);
        return { regions, vertices };
    }, [resultPolygon]);
    const handlePointerDown = (shape) => (event) => {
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
    const handlePointerMove = (event) => {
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
    const endDrag = (event) => {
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
    return (_jsxs("div", { className: "app", children: [_jsxs("aside", { className: "panel", "aria-label": "Controls", children: [_jsxs("header", { className: "panel__header", children: [_jsx("h1", { children: "PolyBool Interactive Demo" }), _jsx("p", { children: "Explore boolean operations between draggable shapes. Each scene uses different geometry constructed with PolyBool's path API." })] }), _jsxs("section", { className: "panel__section", "aria-labelledby": "scene-heading", children: [_jsx("div", { className: "panel__section-title", id: "scene-heading", children: "Scene" }), _jsx("div", { className: "panel__scene-list", children: scenes.map((item) => (_jsx("button", { type: "button", className: item.id === scene.id
                                        ? "panel__toggle panel__toggle--active"
                                        : "panel__toggle", onClick: () => setSceneId(item.id), children: item.label }, item.id))) }), _jsx("p", { className: "panel__hint", children: scene.description })] }), _jsxs("section", { className: "panel__section", "aria-labelledby": "operation-heading", children: [_jsx("div", { className: "panel__section-title", id: "operation-heading", children: "Operation" }), _jsx("div", { className: "panel__operations", children: operations.map((op) => (_jsxs("button", { type: "button", className: op.id === operation
                                        ? "panel__chip panel__chip--active"
                                        : "panel__chip", onClick: () => setOperation(op.id), children: [_jsx("span", { className: "panel__chip-label", children: op.label }), _jsx("span", { className: "panel__chip-hint", children: op.hint })] }, op.id))) })] }), _jsxs("section", { className: "panel__section", "aria-labelledby": "legend-heading", children: [_jsx("div", { className: "panel__section-title", id: "legend-heading", children: "Shapes in play" }), _jsx("ul", { className: "panel__shape-list", children: positionedShapes.map((shape) => {
                                    const pos = positions[shape.id] ?? shape.initialOffset;
                                    return (_jsxs("li", { className: "panel__shape-item", children: [_jsx("span", { className: "panel__shape-swatch", style: { backgroundColor: shape.color } }), _jsxs("div", { children: [_jsx("div", { className: "panel__shape-label", children: shape.label }), _jsxs("div", { className: "panel__shape-position", children: ["(", pos.x.toFixed(0), ", ", pos.y.toFixed(0), ")"] })] })] }, shape.id));
                                }) }), _jsxs("div", { className: "panel__stats", children: [_jsxs("div", { children: ["Result regions", _jsx("span", { className: "panel__stat-value", children: resultStats.regions })] }), _jsxs("div", { children: ["Result vertices", _jsx("span", { className: "panel__stat-value", children: resultStats.vertices })] })] }), combination.error && (_jsx("div", { className: "panel__alert panel__alert--error", children: combination.error.message })), !combination.error && combination.epsilon &&
                                combination.epsilon > 1e-10 && (_jsxs("div", { className: "panel__alert panel__alert--info", children: ["Stability epsilon tuned to ", combination.epsilon.toExponential(1)] })), _jsx("button", { type: "button", className: "panel__reset", onClick: handleReset, children: "Reset positions" })] })] }), _jsx("main", { className: "stage", "aria-label": "Workspace", children: _jsxs("svg", { ref: svgRef, className: "stage__svg", viewBox: "0 0 960 640", onPointerMove: handlePointerMove, onPointerUp: endDrag, onPointerCancel: endDrag, onPointerLeave: (event) => {
                        if (drag) {
                            endDrag(event);
                        }
                    }, role: "img", "aria-labelledby": "svg-title svg-desc", children: [_jsx("title", { id: "svg-title", children: "Boolean result" }), _jsx("desc", { id: "svg-desc", children: "Drag shapes to see the resulting polygon after applying the selected boolean operation." }), _jsx("rect", { className: "stage__grid", x: "0", y: "0", width: "960", height: "640" }), _jsxs("g", { className: "stage__grid-lines", "aria-hidden": "true", children: [Array.from({ length: 9 }).map((_, index) => {
                                    const x = (index + 1) * 96;
                                    return _jsx("line", { x1: x, y1: 0, x2: x, y2: 640 }, `v-${index}`);
                                }), Array.from({ length: 6 }).map((_, index) => {
                                    const y = (index + 1) * 96;
                                    return _jsx("line", { x1: 0, y1: y, x2: 960, y2: y }, `h-${index}`);
                                })] }), resultPolygon && (_jsx("path", { d: polygonToPath(resultPolygon), className: "stage__result", pointerEvents: "none" })), positionedShapes.map((shape) => (_jsx("path", { d: polygonToPath(shape.translated), className: drag?.shapeId === shape.id
                                ? "stage__shape stage__shape--dragging"
                                : "stage__shape", style: {
                                fill: shape.color,
                            }, onPointerDown: handlePointerDown(shape), children: _jsx("title", { children: shape.label }) }, shape.id)))] }) })] }));
}
