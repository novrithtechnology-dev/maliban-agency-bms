import { Suspense } from "react";
import ProductsClient from "@/components/products/productspage";
import { requireModuleAccess } from "@/lib/auth/session";

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading products...</div>}>
      <ProductsPageContent />
    </Suspense>
  );
}

async function ProductsPageContent() {
  await requireModuleAccess("products");

  return <ProductsClient />;
}