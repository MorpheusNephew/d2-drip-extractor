import { useEffect, useRef, useState } from "react";
import {
  decode,
  equip,
  importGuardian,
  starter,
  matches,
} from "@/lib/fashion/outfit";
import type {
  Catalog,
  Item,
  Kind,
  Outfit,
  Equipped,
} from "@/lib/fashion/outfit";
import type { DripResponse } from "@/types/drip";
import { useGuardianSession } from "@/components/hooks";

const prefix = "fashion.v1.";
function read<T>(key: string, empty: T): T {
  try {
    return JSON.parse(localStorage.getItem(prefix + key) ?? "null") ?? empty;
  } catch {
    return empty;
  }
}
async function request<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) {
    throw Error("Unable to load data");
  }
  return r.json();
}
export function useStudio() {
  const [catalog, setCatalog] = useState<Catalog>();
  const [items, index] = useState(new Map<number, Item>());
  const [look, setLook] = useState<Outfit>();
  const [past, back] = useState<Outfit[]>([]),
    [future, forward] = useState<Outfit[]>([]);
  const [saved, store] = useState<Record<string, Outfit>>({});
  const [favorites, star] = useState<number[]>([]);
  const [notice, say] = useState("");
  const [slot, select] = useState(0),
    [kind, tab] = useState<Kind>("armor"),
    [search, find] = useState("");
  const [source, setSource] = useState(""),
    [season, setSeason] = useState("");
  const [recent, remember] = useState<Outfit[]>([]);
  const [limit, show] = useState(48),
    [filter, filterBy] = useState("all");
  const [all, across] = useState(false),
    [focus, inspect] = useState(false);
  const [wide, widen] = useState(false);
  const [compare, pin] = useState<Outfit>(),
    [light, illuminate] = useState(0.95),
    [background, scene] = useState("eclipse");
  const [characters, load] = useState<{
    id: string;
    list: Equipped[];
    owned: Set<number>;
  }>();
  const session = useGuardianSession();
  const status = session.status;
  const membershipId =
    status === "authenticated" ? session.membershipId : undefined;
  const [owner, setOwner] = useState(membershipId);
  const equipmentRequest = useRef<symbol | null>(null);
  useEffect(() => {
    return () => {
      equipmentRequest.current = null;
    };
  }, [membershipId]);
  if (owner !== membershipId) {
    setOwner(membershipId);
    load(undefined);
    if (filter === "owned" || filter === "other") {
      filterBy("all");
    }
    if (owner) {
      say("");
    }
  }
  const account =
    membershipId && membershipId === characters?.id ? characters : null;
  function persist(key: string, value: unknown) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
    } catch {
      say("Storage unavailable. Export JSON before leaving.");
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    request<Catalog>("/api/fashion")
      .then((data) => {
        if (signal.aborted) {
          return;
        }
        const map = new Map(data.items.map((i) => [i.id, i]));
        const restore = () => {
          const recipe = location.hash.slice(1);
          let next = starter(data.items);
          try {
            const text = recipe
              ? decodeURIComponent(recipe)
              : JSON.stringify(read("look", next));
            next = decode(text, map);
            say("");
          } catch {
            say("Outfit unavailable. Showing the starter set.");
          }
          back([]);
          forward([]);
          setLook(next);
        };
        index(map);
        setCatalog(data);
        store(read("saved", {}));
        star(read("favorites", []));
        remember(read("recent", []));
        window.addEventListener("hashchange", restore, { signal });
        restore();
      })
      .catch(() => {
        if (!signal.aborted) {
          say("Catalog unavailable. Run npm run fashion:prepare and reload.");
        }
      });
    return () => {
      controller.abort();
    };
  }, []);
  function apply(next: Outfit, record = true) {
    if (look && record) {
      const list = [
        look,
        ...recent.filter((i) => JSON.stringify(i) !== JSON.stringify(look)),
      ].slice(0, 8);
      remember(list);
      persist("recent", list);
      back([...past.slice(-29), look]);
      forward([]);
    }
    setLook(next);
    say("");
    persist("look", next);
    if (location.hash) {
      history.replaceState(null, "", location.pathname);
    }
  }
  function restore(value: Outfit) {
    try {
      apply(decode(JSON.stringify(value), items));
    } catch {
      say("This outfit references unavailable gear.");
    }
  }
  function changeTab(value: Kind) {
    setSource("");
    setSeason("");
    tab(value);
    find("");
    show(48);
    filterBy("all");
  }
  function save() {
    if (!look) {
      return;
    }
    const name = window.prompt("Name this outfit")?.trim().slice(0, 60);
    if (
      !name ||
      (Object.hasOwn(saved, name) && !window.confirm("Replace this outfit?"))
    ) {
      return;
    }
    const updated = { ...saved, [name]: look };
    store(updated);
    say("Saved " + name);
    persist("saved", updated);
  }
  async function share() {
    const url =
      location.origin +
      location.pathname +
      "#" +
      encodeURIComponent(JSON.stringify(look));
    try {
      await navigator.clipboard.writeText(url);
      say("Share link copied");
    } catch {
      window.prompt("Copy link", url);
    }
  }
  function download() {
    const link = document.createElement("a");
    link.href =
      "data:application/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(look, null, 2));
    link.download = "outfit.json";
    link.click();
  }
  async function upload(file?: File) {
    if (!file) {
      return;
    }
    try {
      if (file.size > 4096) {
        throw Error();
      }
      apply(decode(await file.text(), items));
    } catch {
      say("Choose a valid five-piece outfit JSON.");
    }
  }
  async function connect() {
    if (!membershipId) {
      return;
    }
    const current = Symbol();
    equipmentRequest.current = current;
    say("Reading Guardian equipment…");
    try {
      const [list, collection] = await Promise.all([
        request<Equipped[]>("/api/fashion/equipment"),
        request<DripResponse>("/api/drip"),
      ]);
      if (current !== equipmentRequest.current) {
        return;
      }
      const owned = new Set(
        [
          ...collection.shaders,
          ...Object.values(collection.ownedArmorByClass).flat(),
          ...Object.values(collection.universalOrnamentsByClass).flat(),
          ...Object.values(collection.armorSpecificOrnamentsByClass).flat(),
          ...collection.ownedExoticArmor,
        ].map((i) => i.itemHash),
      );
      load({ id: membershipId, list, owned });
      say("Choose a Guardian to import");
    } catch {
      if (current !== equipmentRequest.current) {
        return;
      }
      say("Could not load equipment. Reconnect from the extractor or retry.");
    }
  }
  const shaders = catalog?.items.filter((i) => i.kind === "shader") ?? [];
  const relevant =
    catalog?.items.filter(
      (item) => look && matches(item, kind, look.guardian, slot),
    ) ?? [];
  const choices = (field: "source" | "season") =>
    Array.from(new Set(relevant.map((i) => i[field] || "Unknown"))).sort();
  const results =
    relevant.filter(
      (item) =>
        (!source || item.source === source) &&
        (!season || item.season === season) &&
        item.name.toLowerCase().includes(search.trim().toLowerCase()) &&
        (filter === "all" ||
          (filter === "favorites" && favorites.includes(item.id)) ||
          (filter === "owned" && account?.owned.has(item.id)) ||
          (filter === "other" && account && !account.owned.has(item.id)) ||
          String(item.tier) === filter),
    ) ?? [];
  return {
    wide,
    widen,
    recent,
    source,
    setSource,
    season,
    setSeason,
    sources: choices("source"),
    seasons: choices("season"),
    catalog,
    items,
    look,
    saved,
    notice,
    slot,
    kind,
    search,
    filter,
    all,
    focus,
    compare,
    light,
    background,
    account,
    status,
    connect,
    importCharacter: (c: Equipped) => {
      try {
        apply(importGuardian(c, items));
      } catch {
        say("Incomplete armor for this Guardian. Choose another.");
      }
    },
    results: results.slice(0, limit),
    count: results.length,
    more: () => show(limit + 48),
    favorites,
    favorite: (id: number) => {
      const next = favorites.includes(id)
        ? favorites.filter((i) => i !== id)
        : [...favorites, id];
      star(next);
      persist("favorites", next);
    },
    select: (i: number) => {
      select(i);
      changeTab(kind === "shader" ? "shader" : "armor");
    },
    changeTab,
    find,
    filterBy,
    across,
    inspect,
    pin,
    illuminate,
    scene,
    save,
    restore,
    share,
    download,
    upload,
    undo: past.length
      ? () => {
          back(past.slice(0, -1));
          forward([look!, ...future]);
          apply(past[past.length - 1], false);
        }
      : undefined,
    redo: future.length
      ? () => {
          forward(future.slice(1));
          back([...past, look!]);
          apply(future[0], false);
        }
      : undefined,
    choose: (id: number) => apply(equip(look!, slot, kind, id, all)),
    preset: (guardian: number) => {
      changeTab("armor");
      apply(starter(catalog!.items, guardian, look!.female));
    },
    body: () => apply({ ...look!, female: !look!.female }),
    random: () =>
      apply({
        ...look!,
        pieces: look!.pieces.map((piece) => ({
          ...piece,
          shader: shaders[Math.floor(Math.random() * shaders.length)].id,
        })),
      }),
  };
}
