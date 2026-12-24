import { Suspense } from "react";
import { requireModuleAccess } from "@/lib/auth/session";
import PurchaseForm from "@/components/purchases/purchase-form";

export default function NewPurchaseRoute() {
  return (
    <Suspense fallback={<div className="p-6">Loading purchase form...</div>}>
      <NewPurchaseContent />
    </Suspense>
  );
}

async function NewPurchaseContent() {
  await requireModuleAccess("purchases");

  return <PurchaseForm />;
}