
import { Suspense } from "react";
import { requireModuleAccess } from "@/lib/auth/session";
import LoadingSummariesPage from "@/components/loading-summaries/loading-summaries-page";

export default function LoadingSummariesRoute() {
  return (
    <Suspense
      fallback={
        <div className="p-6">Loading Loading Summaries...</div>
      }
    >
      <LoadingSummariesContent />
    </Suspense>
  );
}

async function LoadingSummariesContent() {
  await requireModuleAccess("loading-summaries");

  return <LoadingSummariesPage />;
}
