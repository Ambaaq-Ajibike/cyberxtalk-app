import { LoadingState } from "@/components/feedback/async-state";

export default function Loading() {
  return <main className="grid min-h-screen place-items-center"><LoadingState label="Loading…" /></main>;
}
