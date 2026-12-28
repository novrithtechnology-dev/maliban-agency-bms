
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  Package,
  Printer,
  Pencil,
  CheckCircle2,
} from "lucide-react";
import { printDocument } from "@/lib/print/print-template";

interface LoadingSummaryItem {
  id: string;
  productId: string;
  unitRate: string | number;
  caseQuantity: string | number;
  unitQuantity: string | number;
  unitsPerCase: string | number;
  freeQuantity: string | number;
  invoiceQuantity: string | number;
  totalQuantity: string | number;
  returnQuantity: string | number;
  returnFreeQuantity: string | number;
  netStockDeduction: string | number;
  netSalesQuantity: string | number;
  lineAmount: string | number;
  product: {
    id: string;
    productName: string;
    sku: string;
    baseUnit: string;
    caseName: string | null;
  } | null;
}

interface LoadingSummaryDetails {
  id: string;
  summaryNumber: string;
  salesRepId: string;
  salesRep: {
    id: string;
    repName: string;
  } | null;
  invoiceNumbers: string | null;
  invoiceDate: string;
  totalSalesAmount: string | number;
  totalReturnAmount: string | number;
  netSalesAmount: string | number;
  status: string;
  remarks: string | null;
  createdAt: string;
  postedAt: string | null;
  items: LoadingSummaryItem[];
}

function numeric(value: string | number | null | undefined) {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function money(value: string | number) {
  return `LKR ${numeric(value).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function quantity(value: string | number) {
  return numeric(value).toLocaleString("en-LK", {
    maximumFractionDigits: 3,
  });
}

function splitQuantity(
  totalQuantity: string | number,
  unitsPerCase: string | number,
) {
  const total = numeric(totalQuantity);
  const conversion = numeric(unitsPerCase);

  if (conversion <= 0) {
    return {
      cases: 0,
      units: total,
    };
  }

  const cases = Math.floor(total / conversion);
  const units = total - cases * conversion;

  return {
    cases,
    units,
  };
}

function formatDate(value: string | null) {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-gray-800">
        {value || "-"}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles =
    status === "POSTED"
      ? "bg-green-100 text-green-700"
      : status === "CANCELLED"
        ? "bg-red-100 text-red-700"
        : "bg-amber-100 text-amber-700";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${styles}`}
    >
      {status}
    </span>
  );
}

export default function LoadingSummaryDetails({
  summaryId,
}: {
  summaryId: string;
}) {
  const router = useRouter();

  const [summary, setSummary] =
    useState<LoadingSummaryDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchDetails() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/v1/loading-summaries/${encodeURIComponent(summaryId)}`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to load Loading Summary."
          );
        }

        if (active) {
          setSummary(result.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load Loading Summary."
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
  }, [summaryId]);

//   function handlePrint() {
//     window.print();
//   }

    function handlePrint() {
    if (!summary) return;

    const totalStock = summary.items.reduce(
        (total, item) => total + numeric(item.netStockDeduction),
        0,
    );

    printDocument({
        title: "Loading Summary",
        documentNumber: summary.summaryNumber,
        date: formatDate(summary.invoiceDate),
        subtitle: `Sales Representative: ${summary.salesRep?.repName ?? "-"}`,

        orientation: "landscape",
        compact: true,

        columns: [
        {
            key: "product",
            label: "Product",
            width: "22%",
        },
        {
            key: "sku",
            label: "SKU",
        },
        {
            key: "unitRate",
            label: "Unit Rate",
            align: "right",
        },
        {
            key: "invoiceCase",
            label: "Inv Case",
            align: "right",
        },
        {
            key: "invoiceUnit",
            label: "Inv Unit",
            align: "right",
        },
        {
            key: "freeQuantity",
            label: "Free Qty",
            align: "right",
        },
        {
            key: "totalCase",
            label: "Total Case",
            align: "right",
        },
        {
            key: "totalUnit",
            label: "Total Unit",
            align: "right",
        },
        {
            key: "lineAmount",
            label: "Line Amount",
            align: "right",
        },
        {
            key: "returnQuantity",
            label: "Return",
            align: "right",
        },
        {
            key: "returnFreeQuantity",
            label: "Return Free",
            align: "right",
        },
        ],

        rows: summary.items.map((item) => {
        const total = splitQuantity(
            item.totalQuantity,
            item.unitsPerCase,
        );

        return {
            product: item.product?.productName ?? "Unknown Product",
            sku: item.product?.sku ?? "-",
            unitRate: numeric(item.unitRate).toFixed(2),
            invoiceCase: quantity(item.caseQuantity),
            invoiceUnit: quantity(item.unitQuantity),
            freeQuantity: quantity(item.freeQuantity),
            totalCase: quantity(total.cases),
            totalUnit: quantity(total.units),
            lineAmount: money(item.lineAmount),
            returnQuantity: quantity(item.returnQuantity),
            returnFreeQuantity: quantity(item.returnFreeQuantity),
        };
        }),

        summary: [
        {
            label: "Total Net Stock Deduction",
            value: `${quantity(totalStock)} Units`,
        },
        {
            label: "Gross Invoice Amount",
            value: money(summary.totalSalesAmount),
        },
        {
            label: "Return Amount",
            value: money(summary.totalReturnAmount),
        },
        {
            label: "Net Sales Amount",
            value: money(summary.netSalesAmount),
        },
        ],

        notes: [
        `Invoice Numbers: ${summary.invoiceNumbers ?? "-"}`,
        `Status: ${summary.status}`,
        `Remarks: ${summary.remarks ?? "-"}`,
        ].join("\n"),
    });
    }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm text-gray-500">
            Loading Loading Summary...
          </p>
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-3 text-red-600">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm font-medium">
            {error || "Loading Summary not found."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/loading-summaries")}
          className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Back to Loading Summaries
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/loading-summaries"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Loading Summaries
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Loading Summary Details
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View loading, return and sales information.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={summary.status} />

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>

          {summary.status === "DRAFT" && (
            <Link
              href={`/loading-summaries/new?id=${summary.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Pencil className="h-4 w-4" />
              Edit Draft
            </Link>
          )}
        </div>
      </div>

      <div id="loading-summary-print" className="space-y-6">
        {/* BASIC INFORMATION */}

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5 flex items-center gap-2">
            <Package className="h-5 w-5 text-indigo-600" />
            <h2 className="font-semibold text-gray-900">
              Loading Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Info
              label="Summary Number"
              value={summary.summaryNumber}
            />

            <Info
              label="Sales Representative"
              value={summary.salesRep?.repName ?? "-"}
            />

            <Info
              label="Invoice Date"
              value={formatDate(summary.invoiceDate)}
            />

            <Info
              label="Invoice Numbers"
              value={summary.invoiceNumbers ?? "-"}
            />

            <Info
              label="Created Date"
              value={formatDate(summary.createdAt)}
            />

            <Info
              label="Posted Date"
              value={formatDate(summary.postedAt)}
            />

            <Info
              label="Status"
              value={summary.status}
            />

            <Info
              label="Remarks"
              value={summary.remarks ?? "-"}
            />
          </div>
        </section>

        {/* PRODUCT DETAILS */}

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900">
              Loading Summary Items
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {summary.items.length} product(s)
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Unit Rate</th>
                  <th className="px-4 py-3">Inv. Case</th>
                  <th className="px-4 py-3">Inv. Unit</th>
                  <th className="px-4 py-3">Invoice Qty</th>
                  <th className="px-4 py-3">Free Qty</th>
                  <th className="px-4 py-3">Total Qty</th>
                  <th className="px-4 py-3">Return</th>
                  <th className="px-4 py-3">Return Free</th>
                  <th className="px-4 py-3">Net Stock</th>
                  <th className="px-4 py-3">Net Sales Qty</th>
                  <th className="px-4 py-3">Line Amount</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-sm text-gray-600">
                {summary.items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-800">
                        {item.product?.productName ?? "Unknown Product"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.product?.sku ?? "-"}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      {money(item.unitRate)}
                    </td>

                    <td className="px-4 py-3">
                      {quantity(item.caseQuantity)}
                    </td>

                    <td className="px-4 py-3">
                      {quantity(item.unitQuantity)}
                    </td>

                    <td className="px-4 py-3 font-medium">
                      {quantity(item.invoiceQuantity)}
                    </td>

                    <td className="px-4 py-3">
                      {quantity(item.freeQuantity)}
                    </td>

                    <td className="px-4 py-3 font-medium">
                      {quantity(item.totalQuantity)}
                    </td>

                    <td className="px-4 py-3 text-red-600">
                      {quantity(item.returnQuantity)}
                    </td>

                    <td className="px-4 py-3 text-red-600">
                      {quantity(item.returnFreeQuantity)}
                    </td>

                    <td className="px-4 py-3 font-semibold text-indigo-700">
                      {quantity(item.netStockDeduction)}
                    </td>

                    <td className="px-4 py-3">
                      {quantity(item.netSalesQuantity)}
                    </td>

                    <td className="px-4 py-3 font-semibold text-gray-900">
                      {money(item.lineAmount)}
                    </td>
                  </tr>
                ))}

                {summary.items.length === 0 && (
                  <tr>
                    <td
                      colSpan={12}
                      className="px-4 py-12 text-center text-gray-500"
                    >
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* SALES SUMMARY */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-xs font-medium text-gray-500">
              Gross Invoice Amount
            </p>
            <p className="mt-2 text-xl font-bold text-gray-900">
              {money(summary.totalSalesAmount)}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-xs font-medium text-gray-500">
              Return Amount
            </p>
            <p className="mt-2 text-xl font-bold text-red-600">
              - {money(summary.totalReturnAmount)}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="text-xs font-medium text-gray-500">
              Net Sales Amount
            </p>
            <p className="mt-2 text-xl font-bold text-indigo-600">
              {money(summary.netSalesAmount)}
            </p>
          </div>
        </section>

        {/* STOCK INFORMATION */}

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="mb-4 font-semibold text-gray-900">
            Stock Summary
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-indigo-50 p-4">
              <p className="text-xs font-medium text-indigo-700">
                Total Net Stock Deduction
              </p>

              <p className="mt-2 text-2xl font-bold text-indigo-700">
                {quantity(
                  summary.items.reduce(
                    (total, item) =>
                      total + numeric(item.netStockDeduction),
                    0
                  )
                )}
              </p>
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs font-medium text-gray-500">
                Total Products
              </p>

              <p className="mt-2 text-2xl font-bold text-gray-900">
                {summary.items.length}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-gray-500">
            Return quantities and Return Free quantities are deducted
            from the loaded stock. Return Free does not reduce sales
            amount.
          </p>
        </section>

        {summary.status === "POSTED" && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            This Loading Summary has been posted and inventory has
            been updated.
          </div>
        )}
      </div>
    </div>
  );
}
