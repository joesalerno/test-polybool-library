import { combinePolygons, translatePolygon } from "../src/polyUtils";
import { scenes } from "../src/scenes";

const operations: Array<"union" | "intersect" | "difference" | "xor"> = [
  "union",
  "intersect",
  "difference",
  "xor",
];

for (const scene of scenes) {
  for (const operation of operations) {
    for (let i = 0; i < 100; i += 1) {
      const offset = i * 1.5;
      const polygons = scene.shapes.map((shape, index) =>
        translatePolygon(shape.polygon, shape.initialOffset.x + offset * index, shape.initialOffset.y + offset * index),
      );
      const result = combinePolygons(polygons, operation);
      if (result.error) {
        console.log(
          `scene=${scene.id}, op=${operation}, epsilon=${result.epsilon}, error=${result.error.message}`,
        );
        process.exit(1);
      }
    }
  }
}

console.log("All combinations succeeded without errors.");
