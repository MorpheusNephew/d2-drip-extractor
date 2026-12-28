import styles from "./character-loadout.module.css";
import type { CharacterArmorDrip } from "@/types/drip";
import { classTypeLabel } from "@/lib/utils/destiny";
import { ArmorSlotCard } from "@/components/drip/armor-slot-card";

interface CharacterLoadoutProps {
  character: CharacterArmorDrip;
}

export function CharacterLoadout({ character }: CharacterLoadoutProps) {
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.identity}>
          <div
            className={styles.indicator}
            data-class={classTypeLabel(character.classType)}
          ></div>
          <div>
            <div className={styles.name}>
              {classTypeLabel(character.classType)}
            </div>
            <div className={styles.identifier}>ID: {character.characterId}</div>
          </div>
        </div>
        <div className={styles.count}>{character.armorSlots.length} slots</div>
      </div>
      <div className={styles.slots}>
        {character.armorSlots.map((slot) => (
          <ArmorSlotCard
            key={`${character.characterId}-${slot.slot}`}
            slot={slot}
            characterId={character.characterId}
          />
        ))}
      </div>
    </div>
  );
}
