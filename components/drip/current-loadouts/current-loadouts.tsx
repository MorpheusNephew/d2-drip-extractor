import styles from "./current-loadouts.module.css";
import type { CharacterArmorDrip } from "@/types/drip";
import { CharacterLoadout } from "@/components/drip/character-loadout";

interface CurrentLoadoutsProps {
  characters: CharacterArmorDrip[];
}

export function CurrentLoadouts({ characters }: CurrentLoadoutsProps) {
  if (characters.length === 0) {
    return null;
  }

  return (
    <section className={styles.panel}>
      <h3 className={styles.title}>
        <span className={styles.accent}></span>
        Current Loadouts
      </h3>
      <div className={styles.list}>
        {characters.map((char) => (
          <CharacterLoadout key={char.characterId} character={char} />
        ))}
      </div>
    </section>
  );
}
