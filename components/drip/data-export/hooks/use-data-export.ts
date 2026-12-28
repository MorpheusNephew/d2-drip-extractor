import { useEffect, useRef, useState } from "react";
import type { DripResponse } from "@/types/drip";

export function useDataExport(data: DripResponse) {
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const handleDownload = () => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "drip-cosmetics.json";
    a.click();

    URL.revokeObjectURL(url);

    setDownloadStatus("Downloaded!");
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setDownloadStatus(null), 1500);
  };

  return { downloadStatus, handleDownload };
}
