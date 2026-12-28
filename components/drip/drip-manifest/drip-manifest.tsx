import styles from "./drip-manifest.module.css";
import type { DripResponse } from "@/types/drip";
import { OutfitStylist } from "../outfit-stylist";
import { ArsenalSummary } from "../arsenal-summary";
import { CurrentLoadouts } from "../current-loadouts";
import { AgentAccess } from "../agent-access";
import { DataExport } from "../data-export";

interface DripManifestProps {
  data: DripResponse;
}

export function DripManifest({ data }: DripManifestProps) {
  return (
    <div className={styles.manifest}>
      <header className={styles.header}>
        <h2 className={styles.title}>Cosmetic Manifest</h2>
        <p className={styles.description}>
          Complete dataset including shaders, ornaments, armor, and equipped
          loadouts
        </p>
      </header>

      <OutfitStylist data={data} />
      <ArsenalSummary data={data} />
      <CurrentLoadouts characters={data.characterArmorDrip} />
      <AgentAccess />
      <DataExport data={data} />
    </div>
  );
}
