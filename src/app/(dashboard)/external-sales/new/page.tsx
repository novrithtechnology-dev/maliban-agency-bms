
import { Suspense } from "react";
import { requireModuleAccess } from "@/lib/auth/session";
import ExternalSaleForm from "@/components/external-sales/external-sale-form";

export default function NewExternalSaleRoute() {
  return (
    <Suspense
      fallback={
        <div className="p-6">Loading External Sales form...</div>
      }
    >
      <NewExternalSaleContent />
    </Suspense>
  );
}

async function NewExternalSaleContent() {
  await requireModuleAccess("external-sales");

  return <ExternalSaleForm />;
}
