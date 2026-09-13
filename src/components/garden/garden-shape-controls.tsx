"use client";

import type { BonsaiTree } from "../bonsai/tree-model";
import type { TreeForm } from "../bonsai/procedural-tree";
import {
  defaultTreeConfiguration,
  configurationRanges,
} from "../bonsai/tree-configuration";
import type { TreeConfiguration } from "../bonsai/tree-configuration";
import styles from "./garden-care.module.css";

const fields = [
  ["height", "Height"],
  ["spread", "Canopy width"],
  ["trunkWidth", "Trunk weight"],
  ["lean", "Lean"],
  ["fullness", "Foliage fullness"],
  ["needleLength", "Needle length"],
  ["barkTexture", "Bark texture"],
  ["deadwood", "Deadwood weight"],
] as const;

export default function GardenShapeControls({
  tree,
  onForm,
  onConfigure,
  onEnd,
  reference,
  onReference,
}: {
  tree: BonsaiTree;
  onForm: (form: TreeForm) => void;
  onConfigure: (changes: Partial<TreeConfiguration>) => void;
  onEnd: () => void;
  reference: boolean;
  onReference: () => void;
}) {
  const configuration = { ...defaultTreeConfiguration, ...tree.configuration };
  return (
    <div className={styles.shapeControls}>
      <label className={styles.formSelect}>
        Tree form
        <select
          aria-label="Tree form"
          value={tree.form ?? "reference"}
          onChange={(e) => onForm(e.target.value as TreeForm)}
        >
          <option value="reference">Original form</option>
          <option value="upright">Upright</option>
          <option value="windswept">Windswept</option>
          <option value="cascade">Cascade</option>
        </select>
      </label>
      <button
        className={styles.compareButton}
        aria-pressed={reference}
        onClick={onReference}
      >
        {reference ? "Return to live tree" : "Compare original artwork"}
      </button>
      {reference && (
        <p className={styles.referenceNote}>
          Original artwork · controls apply to the live tree
        </p>
      )}
      {fields.map(([field, label]) => (
        <label className={styles.shapeSlider} key={field}>
          <span>{label}</span>
          <input
            type="range"
            aria-label={label}
            min={configurationRanges[field][0]}
            max={configurationRanges[field][1]}
            step={field === "lean" ? 1 : 0.01}
            value={configuration[field]}
            onChange={(e) => onConfigure({ [field]: Number(e.target.value) })}
            onPointerUp={onEnd}
            onPointerCancel={onEnd}
            onBlur={onEnd}
            onKeyUp={onEnd}
          />
          <output>
            {field === "lean"
              ? `${configuration[field]}°`
              : `${Math.round(configuration[field] * 100)}%`}
          </output>
        </label>
      ))}
      <div className={styles.colorChoices} aria-label="Foliage color">
        <span>Foliage tone</span>
        {[
          ["#b9b18a", "Old olive"],
          ["#b8b7a0", "Silver sage"],
          ["#7c947f", "Forest green"],
          ["#c0ac75", "Golden tips"],
        ].map(([color, name]) => (
          <button
            key={color}
            aria-label={name}
            aria-pressed={configuration.foliageColor === color}
            style={{ background: color }}
            onClick={() => {
              onConfigure({ foliageColor: color });
              onEnd();
            }}
          />
        ))}
        <input
          type="color"
          aria-label="Custom foliage color"
          value={configuration.foliageColor}
          onChange={(e) => onConfigure({ foliageColor: e.target.value })}
          onBlur={onEnd}
        />
      </div>
    </div>
  );
}
