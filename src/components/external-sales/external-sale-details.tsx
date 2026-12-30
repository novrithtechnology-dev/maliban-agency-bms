
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  FileText,
  Printer,
  Users,
  Banknote,
  CreditCard,
} from "lucide-react";

import { printDocument } from "@/lib/print/print-template";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

interface ExternalSaleItem {
  id: string;
  dealerName: string;
  billNumber: string | null;
  grossSale: string | number;
  discount: string | number;
  marketReturn: string | number;
  netSale: string | number;
  creditGiven: string | number;
  cashCollection: string | number;
  chequeNumber: string | null;
  chequeAmount: string | number;
}

interface ExternalSaleDetailsData {
  id: string;
  summaryNumber: string;
  summaryDate: string;
  areaName: string | null;
  routeName: string | null;
  notes: string | null;
  createdAt: string;
  items: ExternalSaleItem[];
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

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

function formatDate(value: string | null) {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// -----------------------------------------------------------------------------
// Reusable Components
// -----------------------------------------------------------------------------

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

function SummaryCard({
  label,
  value,
  icon: Icon,
  color = "gray",
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  color?: "gray" | "indigo" | "green" | "amber";
}) {
  const styles = {
    gray: "bg-gray-50 text-gray-800",
    indigo: "bg-indigo-50 text-indigo-700",
    green: "bg-green-50 text-green-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className={`rounded-xl border border-gray-200 p-5 ${styles[color]}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium opacity-80">{label}</p>
        <Icon className="h-5 w-5 opacity-70" />
      </div>

      <p className="mt-3 text-xl font-bold">{value}</p>
    </div>
  );
}

// -----------------------------------------------------------------------------
// External Sale Details
// -----------------------------------------------------------------------------

export default function ExternalSaleDetails({
  saleId,
}: {
  saleId: string;
}) {
  const router = useRouter();

  const [sale, setSale] = useState<ExternalSaleDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ---------------------------------------------------------------------------
  // Fetch Details
  // ---------------------------------------------------------------------------

  useEffect(() => {
    let active = true;

    async function fetchDetails() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/v1/external-sales/${encodeURIComponent(saleId)}`,
          { cache: "no-store" },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to load External Sales Summary.",
          );
        }

        if (active) {
          setSale(result.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load External Sales Summary.",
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
  }, [saleId]);

  // ---------------------------------------------------------------------------
  // Totals
  // ---------------------------------------------------------------------------

  const items = sale?.items ?? [];

  const totalGross = items.reduce(
    (total, item) => total + numeric(item.grossSale),
    0,
  );

  const totalDiscount = items.reduce(
    (total, item) => total + numeric(item.discount),
    0,
  );

  const totalReturn = items.reduce(
    (total, item) => total + numeric(item.marketReturn),
    0,
  );

  const totalNet = items.reduce(
    (total, item) => total + numeric(item.netSale),
    0,
  );

  const totalCredit = items.reduce(
    (total, item) => total + numeric(item.creditGiven),
    0,
  );

  const totalCash = items.reduce(
    (total, item) => total + numeric(item.cashCollection),
    0,
  );

  const totalCheque = items.reduce(
    (total, item) => total + numeric(item.chequeAmount),
    0,
  );

  // Final Balance
  const totalBalance =
    totalNet - (totalCredit + totalCash + totalCheque);

  // ---------------------------------------------------------------------------
  // Print
  // ---------------------------------------------------------------------------

  function handlePrint() {
    if (!sale) return;

    printDocument({
      title: "External Sales Summary",
      documentNumber: sale.summaryNumber,
      date: formatDate(sale.summaryDate),
      subtitle: `Area: ${sale.areaName || "-"} | Route: ${sale.routeName || "-"}`,
      orientation: "landscape",
      compact: true,

      columns: [
        {
          key: "dealer",
          label: "Dealer",
          width: "18%",
        },
        {
          key: "billNumber",
          label: "Bill No",
        },
        {
          key: "grossSale",
          label: "Gross Sale",
          align: "right",
        },
        {
          key: "discount",
          label: "Discount",
          align: "right",
        },
        {
          key: "marketReturn",
          label: "Market Return",
          align: "right",
        },
        {
          key: "netSale",
          label: "Net Sale",
          align: "right",
        },
        {
          key: "credit",
          label: "Credit",
          align: "right",
        },
        {
          key: "cash",
          label: "Cash",
          align: "right",
        },
        {
          key: "chequeNumber",
          label: "Cheque No",
        },
        {
          key: "chequeAmount",
          label: "Cheque Amount",
          align: "right",
        },
      ],

      rows: items.map((item) => ({
        dealer: item.dealerName,
        billNumber: item.billNumber || "-",
        grossSale: money(item.grossSale),
        discount: money(item.discount),
        marketReturn: money(item.marketReturn),
        netSale: money(item.netSale),
        credit: money(item.creditGiven),
        cash: money(item.cashCollection),
        chequeNumber: item.chequeNumber || "-",
        chequeAmount: money(item.chequeAmount),
      })),

      summary: [
        {
          label: "Total Gross Sale",
          value: money(totalGross),
        },
        {
          label: "Total Discount",
          value: money(totalDiscount),
        },
        {
          label: "Total Market Return",
          value: money(totalReturn),
        },
        {
          label: "Total Net Sale",
          value: money(totalNet),
        },
        {
          label: "Total Credit",
          value: money(totalCredit),
        },
        {
          label: "Total Cash Collection",
          value: money(totalCash),
        },
        {
          label: "Total Cheque Amount",
          value: money(totalCheque),
        },
        {
          label: "Final Balance",
          value: money(totalBalance),
        },
      ],

      notes: [
        `Area: ${sale.areaName || "-"}`,
        `Route: ${sale.routeName || "-"}`,
        `Notes: ${sale.notes || "-"}`,
      ].join("\n"),
    });
  }

  // ---------------------------------------------------------------------------
  // Loading State
  // ---------------------------------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-600" />
          <p className="mt-3 text-sm text-gray-500">
            Loading External Sales Summary...
          </p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Error State
  // ---------------------------------------------------------------------------

  if (error || !sale) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-3 text-red-600">
          <AlertCircle className="h-5 w-5" />
          <p className="text-sm font-medium">
            {error || "External Sales Summary not found."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/external-sales")}
          className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Back to External Sales
        </button>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Page
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/external-sales"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to External Sales
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            External Sales Details
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View dealer bills, sales, collections and payment information.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
        >
          <Printer className="h-4 w-4" />
          Print
        </button>
      </div>

      <div id="external-sale-print" className="space-y-6">
        {/* BASIC INFORMATION */}

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5 flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-600" />
            <h2 className="font-semibold text-gray-900">
              Summary Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <Info
              label="Summary Number"
              value={sale.summaryNumber}
            />

            <Info
              label="Summary Date"
              value={formatDate(sale.summaryDate)}
            />

            <Info
              label="Area"
              value={sale.areaName || "-"}
            />

            <Info
              label="Route"
              value={sale.routeName || "-"}
            />

            <Info
              label="Created Date"
              value={formatDate(sale.createdAt)}
            />

            <Info
              label="Dealer Entries"
              value={String(items.length)}
            />
          </div>
        </section>

        {/* DEALER DETAILS */}

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-200 p-5">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-600" />
              <h2 className="font-semibold text-gray-900">
                Dealer Sales Details
              </h2>
            </div>

            <p className="mt-1 text-xs text-gray-500">
              {items.length} dealer entr{items.length === 1 ? "y" : "ies"}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Dealer</th>
                  <th className="px-4 py-3">Bill No</th>
                  <th className="px-4 py-3 text-right">Gross Sale</th>
                  <th className="px-4 py-3 text-right">Discount</th>
                  <th className="px-4 py-3 text-right">Market Return</th>
                  <th className="px-4 py-3 text-right">Net Sale</th>
                  <th className="px-4 py-3 text-right">Credit</th>
                  <th className="px-4 py-3 text-right">Cash</th>
                  <th className="px-4 py-3">Cheque No</th>
                  <th className="px-4 py-3 text-right">Cheque Amount</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-gray-600">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-800">
                      {item.dealerName}
                    </td>

                    <td className="px-4 py-3">
                      {item.billNumber || "-"}
                    </td>

                    <td className="px-4 py-3 text-right">
                      {money(item.grossSale)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      {money(item.discount)}
                    </td>

                    <td className="px-4 py-3 text-right text-red-600">
                      {money(item.marketReturn)}
                    </td>

                    <td className="px-4 py-3 text-right font-semibold text-indigo-700">
                      {money(item.netSale)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      {money(item.creditGiven)}
                    </td>

                    <td className="px-4 py-3 text-right">
                      {money(item.cashCollection)}
                    </td>

                    <td className="px-4 py-3">
                      {item.chequeNumber || "-"}
                    </td>

                    <td className="px-4 py-3 text-right">
                      {money(item.chequeAmount)}
                    </td>
                  </tr>
                ))}

                {items.length === 0 && (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-12 text-center text-gray-500"
                    >
                      No dealer entries found.
                    </td>
                  </tr>
                )}
              </tbody>

              {items.length > 0 && (
                <tfoot>
                  <tr className="border-t border-gray-200 bg-gray-50 font-semibold text-gray-800">
                    <td colSpan={2} className="px-4 py-4">
                      Total
                    </td>

                    <td className="px-4 py-4 text-right">
                      {money(totalGross)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {money(totalDiscount)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {money(totalReturn)}
                    </td>

                    <td className="px-4 py-4 text-right text-indigo-700">
                      {money(totalNet)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {money(totalCredit)}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {money(totalCash)}
                    </td>

                    <td />

                    <td className="px-4 py-4 text-right">
                      {money(totalCheque)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>

        {/* SALES SUMMARY */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Gross Sale"
            value={money(totalGross)}
            icon={Banknote}
          />

          <SummaryCard
            label="Total Discount"
            value={money(totalDiscount)}
            icon={CreditCard}
            color="gray"
          />

          <SummaryCard
            label="Market Return"
            value={money(totalReturn)}
            icon={Banknote}
            color="gray"
          />

          <SummaryCard
            label="Net Sale"
            value={money(totalNet)}
            icon={Banknote}
            color="indigo"
          />

        </section>

        {/* COLLECTION SUMMARY */}

        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-indigo-600" />
            <h2 className="font-semibold text-gray-900">
              Collection Summary
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SummaryCard
              label="Credit Given"
              value={money(totalCredit)}
              icon={CreditCard}
              color="amber"
            />

            <SummaryCard
              label="Cash Collection"
              value={money(totalCash)}
              icon={Banknote}
              color="green"
            />

            <SummaryCard
              label="Cheque Collection"
              value={money(totalCheque)}
              icon={FileText}
              color="indigo"
            />
          </div>
        </section>

        {/* NOTES */}

        {sale.notes && (
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-2 font-semibold text-gray-900">
              Notes
            </h2>

            <p className="whitespace-pre-wrap text-sm text-gray-600">
              {sale.notes}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
