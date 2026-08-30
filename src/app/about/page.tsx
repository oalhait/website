import Link from "next/link";
import styles from "./page.module.css";

const links = [
  ["GitHub", "https://github.com/oalhait"],
  ["LinkedIn", "https://linkedin.com/in/oalhait"],
  ["Résumé", "/resume"],
  ["Email", "mailto:mail@omar.fyi"],
];

export default function About() {
  return (
    <main className={styles.page}>
      <header><Link href="/">Return to the garden</Link></header>
      <article>
        <p className={styles.eyebrow}>About</p>
        <h1>Omar Alhait</h1>
        <p className={styles.intro}>I build things, tend to them, and let the practice change me.</p>
        <nav aria-label="About Omar">
          {links.map(([label, href]) => (
            <a key={label} href={href}>{label}<span aria-hidden="true">↗</span></a>
          ))}
        </nav>
      </article>
      <p className={styles.note}>The longer story lives in the garden.</p>
    </main>
  );
}
