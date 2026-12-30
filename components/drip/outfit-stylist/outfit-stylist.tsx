"use client";

import styles from "./outfit-stylist.module.css";
import { useOutfit, usePreview } from "./hooks";
import { classTypeLabel, slotLabel } from "@/lib/utils/destiny";
import type { DripResponse } from "@/types/drip";

export function OutfitStylist({ data }: { data: DripResponse }) {
  const {
    outfit,
    error,
    pending,
    generate,
    characters,
    character,
    fields,
    changeProvider,
    setModel,
    setKey,
    changeTheme,
    selectCharacter,
    canGenerate,
  } = useOutfit(data);
  const preview = usePreview(data, character?.characterId, outfit);
  const { theme, provider, model, key, selected } = fields;
  return (
    <section className={styles.panel}>
      <h3 className={styles.heading}>Outfit stylist</h3>
      <p className={styles.description}>
        Style your equipped armor with ornaments and shaders from your
        collection.
      </p>
      {!character ? (
        <p className={styles.empty}>
          No equipped armor found. Check your loadout in Destiny and refresh.
        </p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void generate();
          }}
          className={styles.form}
        >
          <fieldset disabled={pending} className={styles.credentials}>
            <label>
              Provider
              <select
                value={provider}
                onChange={(event) => changeProvider(event.target.value)}
                className={styles.field}
              >
                <option>OpenAI</option>
                <option>OpenRouter</option>
              </select>
            </label>
            <label>
              Model
              <input
                required
                maxLength={120}
                value={model}
                onChange={(event) => setModel(event.target.value)}
                className={styles.field}
              />
            </label>
            <label>
              Provider API key
              <input
                type="password"
                required
                autoComplete="off"
                maxLength={1024}
                value={key}
                onChange={(event) => setKey(event.target.value)}
                className={styles.field}
              />
            </label>
          </fieldset>
          <fieldset disabled={pending} className={styles.preferences}>
            <label className={styles.guardian}>
              Guardian
              <select
                className={styles.field}
                value={selected}
                onChange={(event) =>
                  selectCharacter(Number(event.target.value))
                }
              >
                {characters.map((char, index) => (
                  <option key={char.characterId} value={index}>
                    {classTypeLabel(char.classType)} · {index + 1}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.theme}>
              Theme
              <input
                className={styles.field}
                required
                maxLength={240}
                placeholder="A fallen knight in tarnished gold"
                value={theme}
                onChange={(event) => changeTheme(event.target.value)}
              />
            </label>
            <button disabled={!canGenerate} className={styles.generate}>
              {pending
                ? "Styling…"
                : outfit
                  ? "Try another look"
                  : "Generate outfit"}
            </button>
          </fieldset>
          <p className={styles.notice}>
            This server forwards your key, theme, class, slots and item names to{" "}
            {provider} when you generate. API charges apply. The app keeps your
            key in memory until you leave this page.{" "}
            <button
              type="button"
              className={styles.clear}
              onClick={() => setKey("")}
            >
              Clear key
            </button>
          </p>
        </form>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div role="status">
        {pending && (
          <span className={styles.announcement}>Generating your outfit</span>
        )}
        {outfit && (
          <article className={styles.result}>
            <h4 className={styles.title}>{outfit.name}</h4>
            <p className={styles.description}>{outfit.concept}</p>
            <ul className={styles.pieces}>
              {outfit.pieces.map((piece) => (
                <li key={piece.slot} className={styles.piece}>
                  <strong className={styles.slot}>
                    {slotLabel(piece.slot)}
                  </strong>
                  <div>
                    {piece.ornament ?? "Base appearance"}
                    <div className={styles.detail}>{piece.armor}</div>
                  </div>
                  <div>
                    <span className={styles.muted}>Shader · </span>
                    {piece.shader ?? "Default"}
                  </div>
                </li>
              ))}
            </ul>
            {preview.url ? (
              <>
                <div className={styles.preview}>
                  <label className={styles.guardian}>
                    Preview body
                    <select
                      className={styles.field}
                      value={preview.body}
                      onChange={(event) => preview.setBody(event.target.value)}
                    >
                      <option value="1">Body 1 · Masculine</option>
                      <option value="2">Body 2 · Feminine</option>
                    </select>
                  </label>
                  <a
                    className={styles.link}
                    href={preview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Preview in Atelier
                  </a>
                </div>
                <p className={styles.notice}>
                  Your collection omits body type. Body 1 is the default. Opens
                  a new tab without changing your gear. Shader colors may vary.
                </p>
              </>
            ) : (
              <p className={styles.description}>
                {preview.message}{" "}
                {preview.retry && (
                  <button
                    type="button"
                    className={styles.clear}
                    onClick={preview.retry}
                  >
                    Retry preview
                  </button>
                )}
              </p>
            )}
          </article>
        )}
      </div>
    </section>
  );
}
