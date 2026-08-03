import { LoadingState } from "@/components/feedback/async-state";

export default function Loading() {
  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-background/95 backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <LoadingState label="Loading…" />
    </div>
  );
}
