import { useState } from "react";
import { outfitCatalog, type Outfit } from "@/lib/destiny/outfit";
import { classTypeLabel } from "@/lib/utils/destiny";
import type { DripResponse } from "@/types/drip";

export function useOutfit(data: DripResponse) {
  const characters = data.characterArmorDrip.filter(
    (char) =>
      classTypeLabel(char.classType) !== "Unknown" &&
      char.armorSlots.some((item) => item.slot !== "unknown"),
  );
  const [provider, setProvider] = useState("OpenAI");
  const [model, setModel] = useState("gpt-4.1-mini");
  const [key, setKey] = useState("");
  const [selected, setSelected] = useState(0);
  const [theme, setTheme] = useState("");
  const character = characters[selected];
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function resetResult() {
    setOutfit(null);
    setError("");
  }

  function changeProvider(next: string) {
    setProvider(next);
    setKey("");
    setModel(next === "OpenAI" ? "gpt-4.1-mini" : "openai/gpt-4.1-mini");
    resetResult();
  }
  async function generate() {
    if (!theme.trim() || pending || !character) {
      return;
    }
    setPending(true);
    resetResult();
    try {
      const catalog = outfitCatalog(
        data,
        character,
        classTypeLabel(character.classType),
      );
      const response = await fetch("/api/outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme: theme.trim(),
          catalog,
          provider,
          model: model.trim(),
          key: key.trim(),
        }),
      });
      const result = await response.json();
      if (response.ok) {
        setOutfit(result);
      } else {
        setError(result.error || "Try generating another outfit.");
      }
    } catch {
      setError(
        "Could not reach the stylist. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return {
    outfit,
    error,
    pending,
    generate,
    characters,
    character,
    fields: { theme, provider, model, key, selected },
    changeProvider,
    setModel,
    setKey,
    changeTheme: (next: string) => {
      setTheme(next);
      resetResult();
    },
    selectCharacter: (index: number) => {
      setSelected(index);
      resetResult();
    },
    canGenerate: Boolean(
      theme.trim() && model.trim() && key.trim() && character && !pending,
    ),
  };
}
