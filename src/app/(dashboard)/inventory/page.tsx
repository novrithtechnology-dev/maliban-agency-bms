import { Suspense } from "react";
import InventoryPage from "@/components/inventory/inventory-page";
import { requireModuleAccess } from "@/lib/auth/session";

export default function InventoryRoute() {
  return (
    <Suspense fallback={<div className="p-6">Loading inventory...</div>}>
      <InventoryPageContent />
    </Suspense>
  );
}

async function InventoryPageContent() {
  await requireModuleAccess("inventory");

  return <InventoryPage />;
}