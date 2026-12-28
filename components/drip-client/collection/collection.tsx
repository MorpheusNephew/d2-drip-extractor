import {
  LoadingState,
  ErrorState,
  EmptyState,
  DripManifest,
} from "@/components/drip";
import { useCollection } from "./hooks";

export function Collection() {
  const { data, loading, error } = useCollection();

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} />;
  }

  if (!data) {
    return <EmptyState />;
  }

  return <DripManifest data={data} />;
}
