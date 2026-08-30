import styles from "../living-garden.module.css";

export default function GardenAtmosphere() {
  return <>
    <div className={styles.mist} aria-hidden="true" />
    <div className={styles.weatherWash} aria-hidden="true" />
    <div className={styles.vignette} aria-hidden="true" />
  </>;
}
