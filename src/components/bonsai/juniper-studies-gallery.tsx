"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createJuniperStudy, juniperStudies } from "./juniper-studies";
import { TreePreview } from "./tree-playground";
import styles from "./juniper-studies.module.css";
import type { BonsaiTree } from "./tree-model";

function StudyPreview({
  tree,
  mode,
  selected,
  onSelect,
}: {
  tree: BonsaiTree;
  mode: string;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "160px" },
    );
    if (host.current) observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={host} className={styles.preview}>
      {visible && (
        <TreePreview
          tree={tree}
          selected={selected}
          onSelect={onSelect}
          mode={mode}
          zoom={1}
          focus={false}
          hint="Click to highlight a branch"
        />
      )}
    </div>
  );
}

export default function JuniperStudies() {
  const [seed, setSeed] = useState(17);
  const [mode, setMode] = useState("foliage");
  const [selected, setSelected] = useState<Record<string, string>>({});
  const specimens = useMemo(
    () => juniperStudies.map((study) => createJuniperStudy(study.id, seed)),
    [seed],
  );
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/experiments/tree-playground">← Workbench</Link>
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>Juniper / five formation studies</p>
            <h1>Five trees. A fresh look.</h1>
          </div>
          <p>
            Different trunks, branching patterns, and foliage.
            <br />
            Each one is a real tree object you can open and shape.
          </p>
        </div>
        <div className={styles.toolbar}>
          <div>
            <button
              aria-pressed={mode === "foliage"}
              onClick={() => setMode("foliage")}
            >
              With foliage
            </button>
            <button
              aria-pressed={mode === "wood"}
              onClick={() => setMode("wood")}
            >
              Bare branches
            </button>
          </div>
          <div>
            <span>Seed {seed}</span>
            <button onClick={() => setSeed(seed + 1)}>
              Another variation ↗
            </button>
          </div>
        </div>
      </header>
      <div className={styles.grid}>
        {juniperStudies.map((study, i) => (
          <article
            className={styles.card}
            key={study.id}
            aria-label={study.name}
          >
            <div className={styles.label}>
              <span>Study {String(i + 1).padStart(2, "0")}</span>
              <span>{study.foliage}</span>
            </div>
            <StudyPreview
              tree={specimens[i]}
              selected={selected[study.id] ?? ""}
              onSelect={(id) => setSelected({ ...selected, [study.id]: id })}
              mode={mode}
            />
            <div className={styles.caption}>
              <h2>{study.name}</h2>
              <p>{study.description}</p>
              <div>
                <span>{specimens[i].branches.length} editable branches</span>
                <Link
                  href={`/experiments/tree-playground?study=${study.id}&seed=${seed}`}
                >
                  Explore this tree →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <footer className={styles.footer}>
        <p>
          These are new branch structures, with seeded variations in the finer
          shoots and foliage. They use the same editable tree model and renderer
          as the workbench.
        </p>
        <a
          href="https://www.bonsaiempire.com/tree-species/juniper"
          target="_blank"
          rel="noreferrer"
        >
          Juniper foliage reference ↗
        </a>
      </footer>
    </main>
  );
}
