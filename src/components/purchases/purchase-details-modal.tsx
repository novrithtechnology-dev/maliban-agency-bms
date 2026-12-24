"use client";

import { useEffect, useState } from "react";
import {
  X,
  Printer,
  Loader2,
  Package,
  AlertCircle,
} from "lucide-react";
import { printDocument } from "@/lib/print/print-template";

interface PurchaseItem {
  id: string;
  caseQuantity: string;
  additionalQuantity: string;
  unitsPerCase: string;
  baseQuantity: string;
  unitCost: string;
  sellingPrice: string;
  totalAmount: string;
  product: {
    id: string;
    productName: string;
    sku: string;
    baseUnit: string;
  } | null;
}

interface PurchaseDetails {
  id: string;
  purchaseNumber: string;
  purchaseDate: string;
  supplierInvoiceNo: string | null;
  status: string;
  subtotal: string;
  discount: string;
  taxAmount: string;
  totalAmount: string;
  supplier: {
    supplierName: string;
    supplierCode: string | null;
    telephone: string | null;
  } | null;
  items: PurchaseItem[];
}

function money(value: string | number) {
  return `LKR ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PurchaseDetailsModal({
  purchaseId,
  onClose,
}: {
  purchaseId: string;
  onClose: () => void;
}) {
  const [purchase, setPurchase] = useState<PurchaseDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchDetails() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/v1/purchases/${purchaseId}`,
          { cache: "no-store" },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to load purchase details.",
          );
        }

        if (active) {
          setPurchase(result.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load purchase.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchDetails();

    return () => {
      active = false;
    };
  }, [purchaseId]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  function handlePrintPurchase() {
  if (!purchase) return;

  printDocument({
    title: "Purchase Details",
    documentNumber: purchase.purchaseNumber,
    date: new Date(purchase.purchaseDate).toLocaleDateString("en-GB"),
    subtitle: `Supplier: ${purchase.supplier?.supplierName ?? "-"}`,

    columns: [
      { key: "product", label: "Product" },
      { key: "sku", label: "SKU" },
      { key: "unitsPerCase", label: "Units / Case", align: "right" },
      { key: "caseQuantity", label: "Cases", align: "right" },
      { key: "additionalQuantity", label: "Loose Units", align: "right" },
      { key: "unitCost", label: "Cost Price", align: "right" },
      { key: "sellingPrice", label: "Selling Price", align: "right" },
      { key: "baseQuantity", label: "Base Unit Total", align: "right" },
      { key: "totalAmount", label: "Total", align: "right" },
    ],

    rows: purchase.items.map((item) => ({
      product: item.product?.productName ?? "Unknown product",
      sku: item.product?.sku ?? "-",
      unitsPerCase: item.unitsPerCase,
      caseQuantity: item.caseQuantity,
      additionalQuantity: item.additionalQuantity,
      unitCost: money(item.unitCost),
      sellingPrice: money(item.sellingPrice),
      baseQuantity: `${Number(item.baseQuantity).toLocaleString()} ${item.product?.baseUnit ?? ""}`,
      totalAmount: money(item.totalAmount),
    })),

    summary: [
      {
        label: "Total Posted Stock",
        value: `${purchase.items.reduce(
          (total, item) => total + Number(item.baseQuantity || 0),
          0,
        ).toLocaleString()} Units`,
      },
      {
        label: "Subtotal",
        value: money(purchase.subtotal),
      },
      {
        label: "Discount",
        value: money(purchase.discount),
      },
      {
        label: "Tax",
        value: money(purchase.taxAmount),
      },
      {
        label: "Total Price",
        value: money(purchase.totalAmount),
      },
    ],

    notes: `Supplier Invoice: ${purchase.supplierInvoiceNo ?? "-"} | Status: ${purchase.status}`,
  });
}
  
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        {/* HEADER */}

        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Purchase Details
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {purchase?.purchaseNumber ?? "Loading purchase..."}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <div className="text-center">
              <Loader2 className="mx-auto animate-spin text-indigo-600" size={30} />
              <p className="mt-3 text-sm text-gray-500">
                Loading purchase details...
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertCircle className="text-red-500" size={30} />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        ) : purchase ? (
          <div id="purchase-details-print" className="space-y-6 p-5">
            {/* SUPPLIER INFO */}

            <div className="grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-3">
              <Info label="Purchase reference" value={purchase.purchaseNumber} />

              <Info
                label="Supplier"
                value={purchase.supplier?.supplierName ?? "-"}
              />

              <Info
                label="Supplier invoice"
                value={purchase.supplierInvoiceNo ?? "-"}
              />

              <Info
                label="Purchase date"
                value={new Date(purchase.purchaseDate).toLocaleDateString("en-GB")}
              />

              <Info
                label="Supplier telephone"
                value={purchase.supplier?.telephone ?? "-"}
              />

              <Info label="Status" value={purchase.status} />
            </div>

            {/* PURCHASE LINES */}

            <section>
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-900">
                  Purchase Lines · #{purchase.purchaseNumber}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  Stock uses the packaging conversion recorded on each purchase line.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead>
                    <tr className="bg-gray-50 text-[10px] font-semibold uppercase text-gray-500">
                      <th className="rounded-l-lg px-3 py-3">Product</th>
                      <th className="px-3 py-3 text-center">Unit per case</th>
                      <th className="px-3 py-3 text-center">Case</th>
                      <th className="px-3 py-3 text-center">Loose units</th>
                      <th className="px-3 py-3 text-right">Cost price</th>
                      <th className="px-3 py-3 text-right">Selling price</th>
                      <th className="px-3 py-3 text-right">Base unit total</th>
                      <th className="rounded-r-lg px-3 py-3 text-right">Total</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {purchase.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-4">
                          <p className="text-sm font-medium text-gray-800">
                            {item.product?.productName ?? "Unknown product"}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {item.product?.sku ?? ""}
                          </p>
                        </td>

                        <td className="px-3 py-4 text-center text-sm text-gray-600">
                          {item.unitsPerCase}
                        </td>

                        <td className="px-3 py-4 text-center text-sm text-gray-600">
                          {item.caseQuantity}
                        </td>

                        <td className="px-3 py-4 text-center text-sm text-gray-600">
                          {item.additionalQuantity}
                        </td>

                        <td className="px-3 py-4 text-right text-sm text-gray-600">
                          {money(item.unitCost)}
                        </td>

                        <td className="px-3 py-4 text-right text-sm text-gray-600">
                          {money(item.sellingPrice)}
                        </td>

                        <td className="px-3 py-4 text-right text-sm font-semibold text-gray-800">
                          {Number(item.baseQuantity).toLocaleString()}{" "}
                          {item.product?.baseUnit}
                        </td>

                        <td className="px-3 py-4 text-right text-sm font-semibold text-gray-900">
                          {money(item.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* TOTALS */}

            <div className="space-y-3 border-t border-gray-200 pt-4">
              <div className="flex items-center justify-between px-3">
                <span className="text-sm font-medium text-gray-600">
                  Total posted stock
                </span>

                <span className="text-lg font-bold text-indigo-600">
                  {purchase.items.reduce(
                    (total, item) => total + Number(item.baseQuantity || 0),
                    0,
                  ).toLocaleString()} Units
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-indigo-50 px-4 py-4">
                <span className="text-sm font-semibold text-gray-800">
                  Total Price
                </span>

                <span className="text-lg font-bold text-indigo-600">
                  {money(purchase.totalAmount)}
                </span>
              </div>
            </div>

            {/* ACTIONS */}

            <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-4 sm:flex-row print:hidden">
              <button
                onClick={onClose}
                className="h-10 rounded-lg border border-gray-200 px-6 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>

              {/* <button
                onClick={() => window.print()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Printer size={16} />
                Print
              </button> */}

              <button
                onClick={handlePrintPurchase}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Printer size={16} />
                Print
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }

          #purchase-details-print,
          #purchase-details-print * {
            visibility: visible;
          }

          #purchase-details-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
          }

          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase text-gray-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-gray-800">
        {value}
      </p>
    </div>
  );
}