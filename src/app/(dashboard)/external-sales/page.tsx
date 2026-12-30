import { Suspense } from "react";
import ExternalSalesPage from "@/components/external-sales/external-sales-page";
import { requireModuleAccess } from "@/lib/auth/session";

export default function ExternalSalesRoute() {
  return (
    <Suspense fallback={<div className="p-6">Loading external sales...</div>}>
      <ExternalSalesPageContent />
    </Suspense>
  );
}

async function ExternalSalesPageContent() {
  await requireModuleAccess("external-sales");

  return <ExternalSalesPage />;
}