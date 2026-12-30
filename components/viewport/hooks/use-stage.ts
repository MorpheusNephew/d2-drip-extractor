import { useEffect, useRef, useState } from "react";
import type { SceneOptions, mount } from "@/lib/fashion/renderer";
export function useStage(options: SceneOptions) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(options);
  const stage = useRef<ReturnType<typeof mount> | null>(null);
  const [result, set] = useState({ key: "", message: "Loading gear" });
  const status =
    result.key === "startup" || result.key === JSON.stringify(options)
      ? result.message
      : "Loading gear";
  const [motion, showMotion] = useState(false);
  const [paused, setPaused] = useState(false);
  const [retry, reset] = useState(0);
  useEffect(() => {
    let alive = true;
    import("@/lib/fashion/renderer")
      .then(({ mount }) => {
        if (alive && ref.current) {
          stage.current = mount(
            ref.current,
            (message) => {
              const key = JSON.stringify(latest.current);
              set((previous) =>
                previous.key === key && previous.message === message
                  ? previous
                  : { key, message },
              );
            },
            showMotion,
          );
          stage.current.update(latest.current);
        }
      })
      .catch(() => {
        if (alive) {
          set({
            key: "startup",
            message: "Could not start WebGL 2. Enable hardware acceleration.",
          });
        }
      });
    return () => {
      alive = false;
      stage.current?.dispose();
      stage.current = null;
    };
  }, [retry]);
  useEffect(() => {
    latest.current = options;
    stage.current?.update(options);
  }, [options]);
  useEffect(() => {
    stage.current?.pause(paused);
  }, [paused, motion]);
  return {
    motion,
    paused,
    toggleMotion: () => setPaused((value) => !value),
    ref,
    status,
    retry: () => reset((n) => n + 1),
    center: () => stage.current?.center(),
    snapshot: () => stage.current?.snapshot(),
  };
}
