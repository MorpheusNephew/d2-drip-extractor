import styles from "./collection.module.css";
import {
  AgentAccess,
  DataExport,
  LoadingState,
  ErrorState,
  EmptyState,
  DripManifest,
} from "@/components/drip";
import { useCollection } from "./hooks";

export function Collection() {
  const { data, loading, error } = useCollection();

  let content;
  if (loading) {
    content = <LoadingState />;
  } else if (error) {
    content = <ErrorState error={error} />;
  } else if (!data) {
    content = <EmptyState />;
  } else {
    content = <DripManifest data={data} />;
  }

  return (
    <div className={styles.collection}>
      {content}
      <AgentAccess />
      {data && <DataExport data={data} />}
    </div>
  );
}
