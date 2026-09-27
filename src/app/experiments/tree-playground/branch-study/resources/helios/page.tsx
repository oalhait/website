import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import type { Metadata } from "next";
import HeliosProofStudy from "@/components/bonsai/helios-proof-study";
import type { HeliosProof } from "@/components/bonsai/helios-proof-view";
import styles from "@/components/bonsai/branch-study.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Helios organ proof — Plant development" };

export default async function HeliosProofPage() {
  let proofs: HeliosProof[];
  try {
    proofs = await Promise.all(["upstream", "patched"].map(async variant => {
      const file = path.join(process.cwd(), "output", "helios-proof", `${variant}.json`);
      const proof: HeliosProof = JSON.parse(await readFile(file, "utf8"));
      return { ...proof, cases: proof.cases.map(c => ({ ...c, frames: c.frames.filter(f => c.name !== "bean" || f.day <= 16) })) };
    }));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return <main className={styles.page}>
      <Link href="/experiments/tree-playground/branch-study/resources/reference">← Reference study</Link>
      <h1>The native experiment hasn’t run here yet.</h1>
      <p>Generate the local Helios outputs using scripts/helios-proof/README.md, then reload this page.</p>
    </main>;
  }
  return <HeliosProofStudy upstream={proofs[0]} patched={proofs[1]} />;
}
