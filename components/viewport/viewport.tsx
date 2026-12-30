import type { SceneOptions } from "@/lib/fashion/renderer";
import { useStage } from "./hooks";
import styles from "./viewport.module.css";
export function Viewport({
  options,
  title,
}: {
  options: SceneOptions;
  title: string;
}) {
  const { ref, motion, paused, toggleMotion, status, retry, center, snapshot } =
    useStage(options);
  return (
    <section className={styles.view} aria-label={title}>
      <canvas ref={ref} aria-label="3D armor preview" data-ready={!status} />
      {status && (
        <div role="status">
          {status}{" "}
          {!status.startsWith("Loading") && (
            <button onClick={retry}>Retry</button>
          )}
        </div>
      )}
      <footer>
        <button onClick={center}>Recenter</button>
        {motion && (
          <button onClick={toggleMotion}>
            {paused ? "Resume shader" : "Pause shader"}
          </button>
        )}
        <span>{title}</span>
        <button disabled={!!status} onClick={snapshot}>
          Capture PNG
        </button>
      </footer>
    </section>
  );
}
