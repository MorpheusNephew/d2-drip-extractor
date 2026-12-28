"use client";

import styles from "./data-export.module.css";
import { useDataExport } from "./hooks";
import type { DripResponse } from "@/types/drip";

interface DataExportProps {
  data: DripResponse;
}

export function DataExport({ data }: DataExportProps) {
  const { downloadStatus, handleDownload } = useDataExport(data);

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>
            <span className={styles.accent}></span>
            Raw Data Export
          </h3>
          <p className={styles.description}>
            Complete JSON manifest for AI processing
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className={styles.download}
        >
          <svg
            className={styles.icon}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          {downloadStatus ?? "Download JSON"}
        </button>
      </div>
      <div className={styles.preview}>
        <div className={styles.toolbar}>
          <div className={styles.close}></div>
          <div className={styles.minimize}></div>
          <div className={styles.maximize}></div>
          <span className={styles.filename}>drip-cosmetics.json</span>
        </div>
        <pre className={styles.json}>{JSON.stringify(data, null, 2)}</pre>
      </div>
    </section>
  );
}
