
import { Suspense } from "react";
import { requireModuleAccess } from "@/lib/auth/session";
import ExternalSaleDetails from "@/components/external-sales/external-sale-details";

export default async function ExternalSaleDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireModuleAccess("external-sales");

  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="p-6">Loading External Sale Details...</div>
      }
    >
      <ExternalSaleDetails saleId={id} />
    </Suspense>
  );
}
