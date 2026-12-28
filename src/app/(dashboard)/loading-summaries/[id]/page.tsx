
import { Suspense } from "react";
import { requireModuleAccess } from "@/lib/auth/session";
import LoadingSummaryDetails from "@/components/loading-summaries/loading-summary-details";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function LoadingSummaryDetailsRoute({
  params,
}: PageProps) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="p-6">
          Loading Loading Summary Details...
        </div>
      }
    >
      <LoadingSummaryDetailsContent id={id} />
    </Suspense>
  );
}

async function LoadingSummaryDetailsContent({
  id,
}: {
  id: string;
}) {
  await requireModuleAccess("loading-summaries");

  return <LoadingSummaryDetails summaryId={id} />;
}
