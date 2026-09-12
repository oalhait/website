import { branchPoint, drawingNumber as f, resolveBranches } from "./tree-model";
import type { BonsaiTree, ResolvedBranch } from "./tree-model";
import styles from "./tree-study.module.css";

function BranchDrawing({
  branch,
  selected,
  onSelect,
}: {
  branch: ResolvedBranch;
  selected: boolean;
  onSelect?: (id: string) => void;
}) {
  const path = `M${f(branch.start.x)},${f(branch.start.y)} Q${f(branch.control.x)},${f(branch.control.y)} ${f(branch.end.x)},${f(branch.end.y)}`;
  const seed = [...branch.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  const leaves = Array.from({ length: 13 }, (_, i) => {
    const a = i * 2.399 + seed;
    const spread = Math.sqrt(i / 13);
    return {
      x: branch.end.x + Math.cos(a) * 48 * spread,
      y: branch.end.y + Math.sin(a) * 25 * spread - 4,
      rotate: Math.sin(a) * 28,
    };
  });
  const wire = Array.from({ length: 46 }, (_, i) => {
    const t = i / 45;
    const p = branchPoint(branch, t);
    const offset = Math.sin(t * Math.PI * 14) * branch.radius * 0.7;
    return `${i ? "L" : "M"}${f(p.x + offset)},${f(p.y + offset * 0.5)}`;
  }).join(" ");
  return (
    <g
      className={onSelect ? styles.branch : undefined}
      onClick={onSelect ? () => onSelect(branch.id) : undefined}
      data-branch={branch.id}
    >
      {selected && (
        <path
          d={path}
          stroke="#dcc482"
          strokeWidth={branch.radius * 2 + 11}
          opacity=".35"
          fill="none"
          strokeLinecap="round"
        />
      )}
      <path
        d={path}
        stroke="#554c3e"
        strokeWidth={branch.radius * 1.8}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={path}
        stroke="#9a8b70"
        strokeWidth={branch.radius * 0.7}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={path}
        stroke="#c0ae8c"
        strokeWidth="1.3"
        fill="none"
        opacity=".55"
      />
      {branch.foliage > 0 && (
        <g
          transform={`translate(${f(branch.end.x)} ${f(branch.end.y)}) scale(${0.38 + branch.foliage * 0.76}) translate(${f(-branch.end.x)} ${f(-branch.end.y)})`}
        >
          {leaves.map((leaf, i) => (
            <g
              key={i}
              transform={`translate(${f(leaf.x)} ${f(leaf.y)}) rotate(${f(leaf.rotate)})`}
            >
              <path
                d="M-23 7 Q-25-5-13-8 Q-17-20-3-17 Q7-28 14-15 Q28-20 29-6 Q40 4 22 9 Q3 20-23 7"
                fill={["#344e3d", "#435c45", "#52694d", "#607756"][i % 4]}
                opacity=".94"
              />
              {Array.from({ length: 8 }, (_, n) => (
                <path
                  key={n}
                  d={`M${n * 5 - 18} 6 l${n % 2 ? -5 : 4} -14 m-1 8 l-7 -5`}
                  stroke={i % 2 ? "#8d9b69" : "#71885e"}
                  strokeWidth="1.2"
                  fill="none"
                  opacity=".7"
                />
              ))}
            </g>
          ))}
        </g>
      )}
      {branch.wired && (
        <path d={wire} stroke="#c39462" strokeWidth="2.6" fill="none" />
      )}
      {onSelect && (
        <>
          <path
            d={path}
            stroke="transparent"
            strokeWidth={Math.max(26, branch.radius * 3)}
            fill="none"
          />
          <circle
            cx={f(branch.end.x)}
            cy={f(branch.end.y)}
            r="7"
            fill={selected ? "#edda9f" : "#bbc4a1"}
            stroke="#3c5142"
            strokeWidth="2"
          />
        </>
      )}
    </g>
  );
}

export function TreeView({
  tree,
  selected,
  onSelect,
  garden = 0,
  distance = 1,
  departing,
  transition = 0,
}: {
  tree: BonsaiTree;
  selected?: string;
  onSelect?: (id: string) => void;
  garden?: number;
  distance?: number;
  departing?: BonsaiTree;
  transition?: number;
}) {
  const branches = resolveBranches(tree);
  const ghosts = departing
    ? resolveBranches(departing).filter(
        (b) => !tree.branches.some((current) => current.id === b.id),
      )
    : [];
  return (
    <svg
      className={styles.tree}
      viewBox="0 0 800 720"
      aria-label="Juniper tree in a pale green diamond-shaped pot"
      role="img"
    >
      <g opacity={garden} aria-hidden="true">
        <path
          d="M0 401 Q100 276 205 370 Q329 249 440 356 Q560 233 800 375 V720 H0"
          fill="#78826e"
          opacity=".14"
        />
        <ellipse
          cx="400"
          cy="630"
          rx="390"
          ry="80"
          fill="#8a9b91"
          opacity=".18"
        />
        {[0, 1, 2, 3].map((i) => (
          <ellipse
            key={i}
            cx="400"
            cy={642 + i * 7}
            rx={160 + i * 49}
            ry={16 + i * 9}
            fill="none"
            stroke="#b9c6b4"
            strokeWidth="1"
            opacity=".3"
          />
        ))}
      </g>
      <g
        transform={`translate(400 610) scale(${distance}) translate(-400 -610)`}
      >
        <ellipse
          cx="400"
          cy="664"
          rx="107"
          ry="12"
          fill="#0a1913"
          opacity=".2"
        />
        <g aria-hidden="true">
          {branches.map((branch) => (
            <BranchDrawing
              key={branch.id}
              branch={branch}
              selected={selected === branch.id}
              onSelect={onSelect}
            />
          ))}
        </g>
        {ghosts.length > 0 && (
          <g
            opacity={1 - transition}
            transform={`translate(${transition * 25} ${transition * 95})`}
            aria-hidden="true"
          >
            {ghosts.map((branch) => (
              <BranchDrawing key={branch.id} branch={branch} selected={false} />
            ))}
          </g>
        )}
        <path
          d="M310 567 L402 549 491 568 468 638 401 659 334 638Z"
          fill="#809c82"
          stroke="#b0bda0"
          strokeWidth="2"
        />
        <path
          d="M310 567 399 590 491 568 469 638 400 659 334 638Z"
          fill="#94aa8b"
        />
        <path d="M399 590 491 568 469 638 400 659Z" fill="#708d77" />
        <path d="M311 567 401 549 490 568 399 586Z" fill="#bdc6a1" />
        <path d="M324 567 401 554 475 568 399 580Z" fill="#494d35" />
        <path
          d="M345 568 Q364 555 380 565 Q397 552 420 563 Q445 556 462 568 L399 578Z"
          fill="#788558"
        />
        <path d="M400 556 400 566" stroke="#78684f" strokeWidth="22" />
        <path
          d="M340 640 340 650 350 653 353 645 M451 645 452 653 464 649 464 640"
          fill="#6e8870"
        />
        <path
          d="M326 590 342 629 M407 597 406 647"
          stroke="#ccd0aa"
          opacity=".22"
        />
      </g>
    </svg>
  );
}
