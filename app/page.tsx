import Link from "next/link";
import styles from "./page.module.css";
import { Header, DripClient } from "@/components";

export default function Home() {
  return (
    <div className={styles.page}>
      <div className={styles.topEdge}></div>

      <main className={styles.content}>
        <div className={styles.headerContainer}>
          <Header />
          <Link href="/fashion" className="inline-block py-3 text-amber-200">
            Preview Guardian fashion in 3D →
          </Link>

          {/* Hero Section */}
          <div className={styles.hero}>
            <div className={styles.heading}>
              <h1 className={styles.title}>D2 DRIP EXTRACTOR</h1>
              <div className={styles.underline}></div>
            </div>

            <p className={styles.description}>
              Pick a theme and style your Guardian with your own cosmetics, or
              download your collection as JSON.
            </p>

            {/* Feature badges */}
            <div className={styles.badges}>
              <span className={styles.armorBadge}>Armor Analysis</span>
              <span className={styles.shaderBadge}>Shader Library</span>
              <span className={styles.ornamentBadge}>Ornament Collection</span>
            </div>
          </div>

          <DripClient />
        </div>
      </main>

      {/* Bottom accent */}
      <div className={styles.bottomEdge}></div>
    </div>
  );
}
