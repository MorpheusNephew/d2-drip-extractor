import { useEffect, useMemo, useState } from "react";
import type { Outfit } from "@/lib/destiny/outfit";
import { buildPreview } from "@/lib/destiny/preview";
import type { Catalog } from "@/lib/fashion/outfit";
import type { DripResponse } from "@/types/drip";

export function usePreview(
  data: DripResponse,
  characterId: string | undefined,
  outfit: Outfit | null,
) {
  const [body, setBody] = useState("1");
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    outfit: Outfit;
    attempt: number;
    catalog?: Catalog;
  }>();

  useEffect(() => {
    if (!outfit || outfit.pieces.length !== 5) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    async function load(result: Outfit) {
      try {
        const response = await fetch("/api/fashion", {
          cache: "no-store",
          signal,
        });
        const catalog = response.ok ? await response.json() : null;
        if (!signal.aborted) {
          setLoaded({
            outfit: result,
            attempt,
            catalog: Array.isArray(catalog?.items) ? catalog : undefined,
          });
        }
      } catch {
        if (!signal.aborted) {
          setLoaded({ outfit: result, attempt });
        }
      }
    }
    void load(outfit);
    return () => controller.abort();
  }, [outfit, attempt]);

  const url = useMemo(() => {
    if (
      !outfit ||
      !characterId ||
      loaded?.outfit !== outfit ||
      loaded.attempt !== attempt ||
      !loaded.catalog
    ) {
      return;
    }
    try {
      return buildPreview({
        data,
        characterId,
        choices: outfit.choices,
        origin: window.location.origin,
        catalog: loaded.catalog,
        female: body === "2",
      }).url;
    } catch {
      return;
    }
  }, [data, characterId, outfit, loaded, attempt, body]);

  const incomplete = outfit && outfit.pieces.length !== 5;
  const pending = loaded?.outfit !== outfit || loaded?.attempt !== attempt;
  return {
    body,
    setBody,
    url,
    message: incomplete
      ? "Equip all five armor pieces and refresh your collection to preview a full outfit."
      : pending
        ? "Checking Atelier availability…"
        : !url
          ? "Atelier or a selected item is unavailable. Retry after the catalog refreshes or try another look."
          : "",
    retry:
      !incomplete && !pending && !url
        ? () => setAttempt((n) => n + 1)
        : undefined,
  };
}
