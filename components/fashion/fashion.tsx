"use client";
import Link from "next/link";
import { Viewport } from "@/components/viewport";
import { classes, slots, sets } from "@/lib/fashion/outfit";
import { useStudio } from "./hooks";
import s from "./fashion.module.css";

export function Fashion() {
  const ui = useStudio();
  const { catalog, look, items, slot, kind, compare } = ui;
  if (!catalog || !look) {
    return (
      <main className={s.loading}>
        {ui.notice || "Opening the wardrobe…"}
        {ui.notice && <a href="/fashion">Retry</a>}
      </main>
    );
  }
  const current = look.pieces[slot];
  const selected = kind === "armor" ? current.base : current[kind];
  const options = {
    version: catalog.version,
    light: ui.light,
    focus: ui.focus ? slot : -1,
  };
  return (
    <main className={s.studio} data-scene={ui.background}>
      <header className={s.head}>
        <div className={s.brand}>
          <span aria-hidden>◈</span> ATELIER <small>GUARDIAN FASHION</small>
        </div>
        <Link href="/">Collection ↗</Link>
        {ui.status === "authenticated" && (
          <button onClick={ui.connect}>Read equipment</button>
        )}
        {ui.account && (
          <select
            aria-label="Import Guardian"
            value=""
            onChange={(e) =>
              ui.importCharacter(ui.account!.list[+e.target.value])
            }
          >
            <option value="" disabled>
              Import Guardian
            </option>
            {ui.account.list.map((c, i) => (
              <option key={i} value={i}>
                {classes[c.guardian]}{" "}
                {c.loadout ? "Loadout " + c.loadout : "Equipped"}
              </option>
            ))}
          </select>
        )}
      </header>
      <div className={s.layout} data-compare={!!compare} data-wide={ui.wide}>
        <aside className={s.loadout}>
          <div className={s.row}>
            <select
              aria-label="Guardian class"
              value={look.guardian}
              onChange={(e) => ui.preset(+e.target.value)}
            >
              {classes.map((c, i) => (
                <option key={c} value={i}>
                  {c}
                </option>
              ))}
            </select>
            <button onClick={ui.body}>Body {look.female ? "2" : "1"} ⇄</button>
          </div>
          <h2>Equipment</h2>
          {look.pieces.map((piece, i) => {
            const item = items.get(piece.ornament || piece.base)!;
            return (
              <button
                className={s.slot}
                key={i}
                onClick={() => ui.select(i)}
                aria-pressed={slot === i}
              >
                <span
                  className={s.icon}
                  data-tier={item.tier}
                  style={{
                    backgroundImage:
                      "url(https://www.bungie.net" + item.icon + ")",
                  }}
                />
                <span>
                  <small>{slots[i]}</small>
                  <strong>{item.name}</strong>
                  <em>{items.get(piece.shader)?.name || "Original finish"}</em>
                </span>
              </button>
            );
          })}
          <button onClick={() => ui.preset(look.guardian)}>
            Equip {sets[look.guardian]} set
          </button>
          <h2>Studio</h2>
          <label>
            Light{" "}
            <input
              type="range"
              aria-label="Light"
              min=".3"
              max="3"
              step=".1"
              value={ui.light}
              onChange={(e) => ui.illuminate(+e.target.value)}
            />
          </label>
          <select
            aria-label="Background"
            value={ui.background}
            onChange={(e) => ui.scene(e.target.value)}
          >
            <option value="eclipse">Eclipse</option>
            <option value="frost">Frost</option>
            <option value="mars">Mars</option>
          </select>
        </aside>
        <div className={s.stage}>
          <div className={s.tools}>
            <button
              onClick={() => ui.inspect(!ui.focus)}
              aria-pressed={ui.focus}
            >
              {ui.focus ? "Full body" : "Inspect " + slots[slot]}
            </button>
            <span>Drag to orbit · Scroll to zoom · Right drag to pan</span>
            <button onClick={() => ui.widen(!ui.wide)} aria-pressed={ui.wide}>
              {ui.wide ? "Show panels" : "Hide panels"}
            </button>
          </div>
          <div className={s.views}>
            {compare && (
              <Viewport title="Pinned" options={{ ...options, ...compare }} />
            )}
            <Viewport
              title={compare ? "Current" : ""}
              options={{ ...options, ...look }}
            />
          </div>
          <div className={s.note}>
            Approximate materials · Static pose · Glows and effects may differ
          </div>
        </div>
        <aside className={s.library}>
          <h2>
            {slots[slot]} <span>{ui.count} results</span>
          </h2>
          <nav>
            {(["armor", "ornament", "shader"] as const).map((k) => (
              <button
                key={k}
                onClick={() => ui.changeTab(k)}
                aria-pressed={k === kind}
              >
                {k}
              </button>
            ))}
          </nav>
          <input
            type="search"
            placeholder={"Search " + kind}
            aria-label={"Search " + kind}
            value={ui.search}
            onChange={(e) => ui.find(e.target.value)}
          />
          <div className={s.row}>
            <select
              aria-label="Filter"
              value={ui.filter}
              onChange={(e) => ui.filterBy(e.target.value)}
            >
              <option value="all">All items</option>
              <option value="favorites">Favorites</option>
              <option value="5">Legendary</option>
              <option value="6">Exotic</option>
              {ui.account && (
                <>
                  <option value="owned">In collection</option>
                  <option value="other">Outside collection</option>
                </>
              )}
            </select>
            {kind !== "armor" && (
              <button onClick={() => ui.choose(0)}>Remove</button>
            )}
          </div>
          <div className={s.row}>
            <select
              aria-label="Source"
              value={ui.source}
              onChange={(e) => ui.setSource(e.target.value)}
            >
              <option value="">All sources</option>
              {ui.sources.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <select
              aria-label="Season estimate"
              title="Estimated from collection sources and shared watermarks"
              value={ui.season}
              onChange={(e) => ui.setSeason(e.target.value)}
            >
              <option value="">Season ≈</option>
              {ui.seasons.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          {kind === "shader" && (
            <div className={s.row}>
              <label>
                <input
                  type="checkbox"
                  checked={ui.all}
                  onChange={(e) => ui.across(e.target.checked)}
                />{" "}
                All slots
              </label>
              <button onClick={ui.random}>Randomize all</button>
            </div>
          )}
          {kind === "ornament" && (
            <p>Visual preview only. In-game compatibility varies.</p>
          )}
          <div className={s.grid} key={kind + slot + ui.search + ui.filter}>
            {ui.results.map((item) => (
              <div className={s.tile} key={item.id}>
                <button
                  title={item.name}
                  aria-pressed={selected === item.id}
                  onClick={() => ui.choose(item.id)}
                >
                  <span
                    className={s.icon}
                    data-tier={item.tier}
                    style={{
                      backgroundImage:
                        "url(https://www.bungie.net" + item.icon + ")",
                    }}
                  />
                  <span>{item.name}</span>
                </button>
                <button
                  aria-label={"Favorite " + item.name}
                  aria-pressed={ui.favorites.includes(item.id)}
                  onClick={() => ui.favorite(item.id)}
                >
                  ★
                </button>
              </div>
            ))}
            {!ui.count && <p>No matches. Change the filter or search.</p>}
            {ui.count > ui.results.length && (
              <button onClick={ui.more}>Load more</button>
            )}
          </div>
        </aside>
      </div>
      <div className={s.bar}>
        <button disabled={!ui.undo} onClick={ui.undo}>
          ↶ Undo
        </button>
        <button disabled={!ui.redo} onClick={ui.redo}>
          ↷ Redo
        </button>
        <button onClick={() => ui.preset(look.guardian)}>Reset</button>
        <button
          aria-pressed={!!compare}
          onClick={() => ui.pin(compare ? undefined : look)}
        >
          {compare ? "End comparison" : "Compare"}
        </button>
        <select
          aria-label="Saved outfits"
          value=""
          onChange={(e) => ui.restore(ui.saved[e.target.value])}
        >
          <option value="" disabled>
            Saved outfits
          </option>
          {Object.keys(ui.saved).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Recently viewed"
          value=""
          onChange={(e) => ui.restore(ui.recent[+e.target.value])}
        >
          <option value="" disabled>
            Recent
          </option>
          {ui.recent.map((look, i) => (
            <option key={i} value={i}>
              {i + 1} · {classes[look.guardian]} ·{" "}
              {items.get(look.pieces[0].ornament || look.pieces[0].base)?.name}
            </option>
          ))}
        </select>
        <button onClick={ui.download}>Export JSON</button>
        <label className={s.upload}>
          Import JSON
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              ui.upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <button onClick={ui.share}>Share</button>
        <button className={s.gold} onClick={ui.save}>
          Save outfit
        </button>
      </div>
      {ui.notice && (
        <div role="status" className={s.notice}>
          {ui.notice}
        </div>
      )}
      <footer className={s.credit}>
        © Bungie, Inc. All rights reserved. Destiny, the Destiny Logo, Bungie
        and the Bungie logo are among the trademarks of Bungie, Inc.
      </footer>
    </main>
  );
}
