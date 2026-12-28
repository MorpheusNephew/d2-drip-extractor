import styles from "./armor-slot-card.module.css";
import type { CharacterArmorSlot } from "@/types/drip";
import { slotLabel } from "@/lib/utils/destiny";

interface ArmorSlotCardProps {
  slot: CharacterArmorSlot;
  characterId: string;
}

export function ArmorSlotCard({ slot, characterId }: ArmorSlotCardProps) {
  return (
    <div
      key={`${characterId}-${slot.slot}`}
      className={styles.card}
      data-exotic={slot.isExotic}
    >
      <div className={styles.identity}>
        {slot.icon && (
          <div className={styles.artwork}>
            <img
              src={`https://www.bungie.net${slot.icon}`}
              alt={slot.baseItemName}
              className={styles.icon}
            />
            {slot.isExotic && <div className={styles.exoticIndicator}></div>}
          </div>
        )}
        <div className={styles.description}>
          <div className={styles.slot}>{slotLabel(slot.slot)}</div>
          <div className={styles.name}>{slot.baseItemName}</div>
          {slot.isExotic && <div className={styles.rarity}>Exotic</div>}
        </div>
      </div>
      <div className={styles.counts}>
        <div className={styles.row}>
          <span>Universal:</span>
          <span className={styles.universal}>
            {slot.availableUniversalOrnaments.length}
          </span>
        </div>
        <div className={styles.row}>
          <span>Specific:</span>
          <span className={styles.specific}>
            {slot.availableArmorSpecificOrnaments.length}
          </span>
        </div>
      </div>
    </div>
  );
}
