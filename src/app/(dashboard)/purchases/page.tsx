import { Suspense } from "react";
import PurchasesPage from "@/components/purchases/purchases-page";
import { requireModuleAccess } from "@/lib/auth/session";

export default function PurchasesRoute() {
  return (
    <Suspense fallback={<div className="p-6">Loading purchases...</div>}>
      <PurchasesPageContent />
    </Suspense>
  );
}

async function PurchasesPageContent() {
  await requireModuleAccess("purchases");

  return <PurchasesPage />;
}