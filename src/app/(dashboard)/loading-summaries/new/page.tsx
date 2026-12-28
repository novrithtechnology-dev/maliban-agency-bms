import { Suspense } from "react";
import { requireModuleAccess } from "@/lib/auth/session";
import LoadingSummaryForm from "@/components/loading-summaries/loading-summary-form";

export default function NewLoadingSummaryRoute() {
  return (
    <Suspense
      fallback={
        <div className="p-6">Loading Loading Summary form...</div>
      }
    >
      <NewLoadingSummaryContent />
    </Suspense>
  );
}

async function NewLoadingSummaryContent() {
  await requireModuleAccess("loading-summaries");

  return <LoadingSummaryForm />;
}