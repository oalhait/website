import type { GrowthDrawing } from "./growth-drawing";
import { outlinePath } from "./development-view";

type SketchBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export default function DevelopmentSketch({
  drawing,
  bounds,
  label,
  growing = [],
}: {
  drawing: GrowthDrawing;
  bounds: SketchBounds;
  label: string;
  growing?: readonly string[];
}) {
  return (
    <svg
      viewBox={`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`}
      role="img"
      aria-label={label}
      style={{ width: "100%", height: "100%", display: "block" }}
    >
      <line
        x1={bounds.x}
        x2={bounds.x + bounds.width}
        y1={0}
        y2={0}
        stroke="#b9c5b4"
        strokeWidth={0.7}
      />
      {drawing.wood.map((wood) => (
        <path
          key={wood.id}
          d={outlinePath(wood.outline)}
          fill={growing.includes(wood.id) ? "#70915c" : "#665447"}
          stroke={growing.includes(wood.id) ? "#70915c" : "#665447"}
          strokeWidth={0.3}
        />
      ))}
    </svg>
  );
}
