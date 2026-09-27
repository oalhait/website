import type { projectBranchSpecimen } from "@/lib/plant-growth/branch-specimen";

type Projection = ReturnType<typeof projectBranchSpecimen>;
export type BranchViewMode = "structure" | "shoots" | "leaves";
const number = (n: number) => Number(n.toFixed(4));
const point = (p: { x: number; y: number }) => `${number(p.x)},${number(p.y)}`;
export const branchViewModes: {
  id: BranchViewMode;
  title: string;
  description: string;
}[] = [
  {
    id: "structure",
    title: "Bare structure",
    description: "Every woody branch and green shoot, with its leaves removed.",
  },
  {
    id: "shoots",
    title: "Wood & living shoots",
    description: "Older wood in brown. Leaf-bearing shoots in green.",
  },
  {
    id: "leaves",
    title: "Scale-leaf coverage",
    description: "The same shoots wrapped in small, overlapping leaves.",
  },
];
export default function BranchDrawing({
  projection,
  mode,
  selected,
  onSelect,
  detail = false,
  bounds,
  label,
  newGrowth,
  selectionWidth = 3.5,
}: {
  projection: Projection;
  mode: BranchViewMode;
  selected?: string;
  bounds?: Projection["bounds"];
  label?: string;
  newGrowth?: Record<string, number>;
  selectionWidth?: number;
  onSelect?: (id: string) => void;
  detail?: boolean;
}) {
  const focus =
    projection.shoots.find((s) => s.id === selected) ?? projection.shoots[0];
  const visible = detail ? [focus] : projection.shoots;
  const b = detail
    ? {
        x: Math.floor(Math.min(...focus.points.map((p) => p.x))) - 4,
        y: Math.floor(Math.min(...focus.points.map((p) => p.y))) - 4,
        width:
          Math.ceil(
            Math.max(...focus.points.map((p) => p.x)) -
              Math.min(...focus.points.map((p) => p.x)),
          ) + 8,
        height:
          Math.ceil(
            Math.max(...focus.points.map((p) => p.y)) -
              Math.min(...focus.points.map((p) => p.y)),
          ) + 8,
      }
    : (bounds ?? projection.bounds);
  return (
    <svg
      viewBox={`${b.x} ${b.y} ${b.width} ${b.height}`}
      role="img"
      aria-label={
        label ??
        (detail
          ? `Scale leaves on ${selected}`
          : branchViewModes.find((m) => m.id === mode)!.title)
      }
    >
      {visible.map((shoot) => {
        const path = `M ${shoot.points.map(point).join(" L ")}`;
        const color =
          mode === "structure"
            ? "#69746d"
            : shoot.material === "wood"
              ? "#796454"
              : "#63805a";
        return (
          <g key={shoot.id} data-shoot-id={shoot.id}>
            <title>{`${shoot.id} · ${shoot.material === "wood" ? "older wood" : (shoot.woodPointCount ?? 0) > 1 ? "shoot with older wood" : "green shoot"} · branching order ${shoot.order}`}</title>
            {selected === shoot.id && !detail && (
              <path
                d={path}
                fill="none"
                stroke="#bc8d44"
                strokeWidth={selectionWidth}
                opacity={0.45}
                strokeLinecap="round"
              />
            )}
            <path
              d={path}
              fill="none"
              stroke={color}
              data-centerline={shoot.id}
              strokeWidth={shoot.radius * 2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {(shoot.woodPointCount ?? 0) > 1 && (
              <path
                d={`M ${shoot.points.slice(0, shoot.woodPointCount).map(point).join(" L ")}`}
                fill="none"
                stroke={mode === "structure" ? "#69746d" : "#796454"}
                strokeWidth={(shoot.woodRadius ?? shoot.radius) * 2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {shoot.material === "wood" && mode !== "structure" && (
              <path
                d={path}
                fill="none"
                stroke="#af9b7f"
                strokeWidth={shoot.radius * 0.35}
                strokeDasharray="2.1 1.3 4 .8"
                opacity={0.65}
              />
            )}
            {mode === "leaves" &&
              [...shoot.scales]
                .filter((scale) => scale.normal.z >= -0.1)
                .sort((a, b) => a.points[0].z - b.points[0].z)
                .map((scale, i) => {
                  const [base, left, tip, right] = scale.points;
                  return (
                    <path
                      key={i}
                      d={`M ${point(base)} Q ${point(left)} ${point(tip)} Q ${point(right)} ${point(base)} Z`}
                      fill={
                        scale.shade < 0.33
                          ? "#658052"
                          : scale.shade < 0.66
                            ? "#7e9866"
                            : "#8ca375"
                      }
                      stroke="#c2cfa1"
                      strokeWidth={0.09}
                      strokeLinejoin="round"
                    />
                  );
                })}
            {newGrowth?.[shoot.id] !== undefined && (
              <path
                d={`M ${shoot.points.slice(newGrowth[shoot.id]).map(point).join(" L ")}`}
                data-new-growth={shoot.id}
                fill="none"
                stroke="#167c82"
                strokeWidth={0.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
            {!detail && onSelect && shoot.material === "green" && (
              <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={3}
                onClick={() => onSelect(shoot.id)}
                style={{ cursor: "pointer" }}
              />
            )}
          </g>
        );
      })}
      {!detail && (
        <g stroke="#79867b" strokeWidth={0.35} fill="#617168">
          <path
            d={`M ${b.x + 7} ${b.y + b.height - 6} h 10 m -10 -1.5 v 3 m 10 -3 v 3`}
            fill="none"
          />
          <text x={b.x + 7} y={b.y + b.height - 9} stroke="none" fontSize="2.4">
            10 mm · assumed dimensions
          </text>
        </g>
      )}
    </svg>
  );
}
