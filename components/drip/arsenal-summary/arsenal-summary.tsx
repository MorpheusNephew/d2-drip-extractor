import styles from "./arsenal-summary.module.css";
import type { DripResponse, DestinyClassName } from "@/types/drip";
import { SummaryCard } from "@/components/drip/summary-card";

interface ArsenalSummaryProps {
  data: DripResponse;
}

export function ArsenalSummary({ data }: ArsenalSummaryProps) {
  const classes: DestinyClassName[] = ["hunter", "titan", "warlock", "unknown"];

  const countUniversalOwned = classes.reduce(
    (sum, c) => sum + data.universalOrnamentsByClass[c].length,
    0,
  );
  const countUniversalWishlist = classes.reduce(
    (sum, c) => sum + data.wishlistUniversalOrnamentsByClass[c].length,
    0,
  );
  const countArmorSpecific = classes.reduce(
    (sum, c) => sum + data.armorSpecificOrnamentsByClass[c].length,
    0,
  );
  const countArmorOwned = classes.reduce(
    (sum, c) => sum + data.ownedArmorByClass[c].length,
    0,
  );
  const countExotics = data.ownedExoticArmor.length;
  const countCharacters = data.characterArmorDrip.length;

  return (
    <section className={styles.panel}>
      <h3 className={styles.title}>
        <span className={styles.accent}></span>
        Arsenal Summary
      </h3>
      <div className={styles.grid}>
        <SummaryCard label="Shaders" value={data.shaders.length} color="blue" />
        <SummaryCard
          label="Universal Ornaments"
          value={countUniversalOwned}
          color="cyan"
          subtitle="Owned"
        />
        <SummaryCard
          label="Wishlist Ornaments"
          value={countUniversalWishlist}
          color="purple"
          subtitle="Universal"
        />
        <SummaryCard
          label="Armor Ornaments"
          value={countArmorSpecific}
          color="gold"
          subtitle="Armor-Specific"
        />
        <SummaryCard
          label="Armor Pieces"
          value={countArmorOwned}
          color="emerald"
          subtitle="Legendary + Exotic"
        />
        <SummaryCard
          label="Exotic Armor"
          value={countExotics}
          color="amber"
          subtitle="Pieces"
          gradient
        />
        <SummaryCard
          label="Active Guardians"
          value={countCharacters}
          color="rose"
          subtitle="Characters"
        />
      </div>
    </section>
  );
}
