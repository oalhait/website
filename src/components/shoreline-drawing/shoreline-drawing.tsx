import { cubicRibbon, cubicStroke } from "./ink-paths.mjs";
import { reedGroups } from "./reed-drawing.mjs";
import BasalStrokes from "./basal-strokes";
import { DistantContours, PaperGrain, RootUndergrowth, ShorelineDefs, WaterMarks, WaterWash } from "./shoreline-surfaces";

export default function ShorelineDrawing({ className }: { className?: string }) {
  return <svg viewBox="140 398 530 265" role="img" aria-label="A still authored ink drawing of leaning reeds, a soft distant bank, and broken water reflections" className={className} data-authored-scene>
    <ShorelineDefs />
    <DistantContours />
    <WaterWash />
    <RootUndergrowth />
    <BasalStrokes />
    <g data-drawing-part="reeds" filter="url(#drawing-ink-edge)">
      {reedGroups.map(group => <g key={group.id} data-reed-group={group.id} opacity={group.tone === "far" ? .84 : 1}>
        {group.plants.map((plant, plantIndex) => <g key={plant.id} id={`drawing-${plant.id}`} data-plant={plant.id}>
          <path d={cubicRibbon(plant.stem, group.tone === "far" ? 1.65 : 2.4)} fill="#435a50" stroke="#354c46" strokeWidth=".35" />
          <path d={cubicStroke(plant.stem)} fill="none" stroke="#b1ac86" strokeWidth=".32" transform="translate(.45 0)" opacity=".8" />
          {plant.leaves.map((leaf, index) => <g key={index}>
            <path d={cubicRibbon(leaf.curve, leaf.width)} fill={["#576a56", "#777d5c", "#596e62", "#5a6a53"][plantIndex % 4]} stroke="#344b44" strokeWidth=".46" />
            <path d={cubicStroke(leaf.curve)} fill="none" stroke="#b9b393" strokeWidth=".35" opacity={index % 3 === 0 ? .7 : .37} />
          </g>)}
        </g>)}
      </g>)}
    </g>
    <g data-drawing-part="reflections" clipPath="url(#drawing-water)" mask="url(#drawing-reflection-mask)" opacity=".9" filter="url(#drawing-reflection-ink)">
      {reedGroups.flatMap(group => group.plants.map(plant => <use key={plant.id} href={`#drawing-${plant.id}`} transform={`translate(0 ${plant.stem[0][1] * 1.39}) scale(1 -.39)`} />))}
    </g>
    <WaterMarks />
    <PaperGrain />
  </svg>;
}
