"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Printer,
  Package,
  Users,
  Boxes,
  Layers3,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  CalendarDays,
  RefreshCw,
  Banknote,
} from "lucide-react";
import PurchaseDetailsModal from "./purchase-details-modal";
import { printDocument } from "@/lib/print/print-template";


interface Purchase {
  id: string;
  purchaseNumber: string;
  supplierName: string;
  supplierInvoiceNo: string | null;
  purchaseDate: string;
  itemCount: number;
  totalCases: string;
  totalUnits: string;
  subtotal: string;
  discount: string;
  totalAmount: string;
  paidAmount: string;
  balanceAmount: string;
  status: string;
}

interface Summary {
  totalPurchases: number;
  totalCases: string;
  totalUnits: string;
  totalPurchaseValue: string;
  draftPurchases: number;
  postedPurchases: number;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const initialSummary: Summary = {
  totalPurchases: 0,
  totalCases: "0",
  totalUnits: "0",
  totalPurchaseValue: "0",
  draftPurchases: 0,
  postedPurchases: 0,
};

const initialPagination: Pagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

function money(value: string | number) {
  return `LKR ${Number(value || 0).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [summary, setSummary] = useState(initialSummary);
  const [pagination, setPagination] = useState(initialPagination);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [period, setPeriod] = useState("thisMonth");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedPurchase, setSelectedPurchase] =
    useState<Purchase | null>(null);

  const fetchPurchases = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        status,
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (fromDate) {
        params.set("fromDate", fromDate);
      }

      if (toDate) {
        params.set("toDate", toDate);
      }

      const response = await fetch(
        `/api/v1/purchases?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load purchases.",
        );
      }

      const data = result.data ?? {};

      // Supports the current service response shape.
      const purchaseData =
        data.purchases ??
        data.data ??
        [];

      setPurchases(purchaseData);
      // setSummary(data.summary ?? initialSummary);
      setPagination(data.pagination ?? initialPagination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, fromDate, toDate]);

  const fetchPurchaseSummary = useCallback(async () => {
  try {
    const params = new URLSearchParams({
      period,
    });

    const response = await fetch(
      `/api/v1/purchases/summary?${params.toString()}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Failed to load purchase summary.",
      );
    }

    setSummary(result.data ?? initialSummary);
  } catch (err) {
    console.error("Purchase summary loading failed:", err);
  }
  }, [period]);

  useEffect(() => {
  fetchPurchaseSummary();
}, [fetchPurchaseSummary]);

  useEffect(() => {
    const timer = setTimeout(fetchPurchases, 300);
    return () => clearTimeout(timer);
  }, [fetchPurchases]);

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  const handlePrintPurchases = () => {
    printDocument({
      title: "Purchase List",
      date: new Date().toLocaleDateString(),
      columns: [
        { key: "purchaseNumber", label: "Purchase No" },
        { key: "supplierName", label: "Supplier" },
        { key: "supplierInvoiceNo", label: "Invoice No" },
        { key: "purchaseDate", label: "Date" },
        { key: "itemCount", label: "Items", align: "right" },
        { key: "totalAmount", label: "Total Amount", align: "right" },
        { key: "status", label: "Status" },
      ],
      rows: purchases.map((purchase) => ({
        purchaseNumber: purchase.purchaseNumber,
        supplierName: purchase.supplierName,
        supplierInvoiceNo: purchase.supplierInvoiceNo || "-",
        purchaseDate: purchase.purchaseDate,
        itemCount: purchase.itemCount,
        totalAmount: `LKR ${purchase.totalAmount}`,
        status: purchase.status,
      })),
    });
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Purchasing Dashboard
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Track all purchases, suppliers, and stock posted to inventory.
          </p>
        </div>

        <div className="flex gap-3">
          {/* <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
          >
            <Printer size={16} />
            Print
          </button> */}

          <button
            type="button"
            onClick={handlePrintPurchases}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
          >
            <Printer size={16} />
            Print
          </button>

          <Link
            href="/purchases/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={17} />
            Add Purchase
          </Link>
        </div>
      </div>

      {/* DASHBOARD PERIOD FILTER */}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">


        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="h-10 min-w-[170px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-indigo-400"
        >
          <option value="today">Today</option>
          <option value="thisWeek">This Week</option>
          <option value="thisMonth">This Month</option>
          <option value="threeMonths">Last 3 Months</option>
          <option value="thisYear">This Year</option>
          <option value="allTime">All Time</option>
        </select>
      </div>

      {/* SUMMARY */}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryCard
        title="Purchase Records"
        value={summary.totalPurchases}
        description="Purchases in selected period"
        icon={Package}
      />

      <SummaryCard
        title="Boxes Purchased"
        value={summary.totalCases}
        description="Total cases purchased"
        icon={Boxes}
      />

      <SummaryCard
        title="Units Purchased"
        value={summary.totalUnits}
        description="Total base units purchased"
        icon={Layers3}
      />

      <SummaryCard
        title="Total Purchasing Cost"
        value={money(summary.totalPurchaseValue)}
        description="Posted purchases only"
        icon={Banknote}
        highlight
      />
    </div>

      {/* FILTERS */}

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search purchase / invoice / supplier"
              className="h-11 w-full rounded-lg border border-gray-200 text-gray-700 bg-gray-50 pl-10 pr-4 text-sm outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border border-gray-200 text-gray-700 bg-gray-50 px-3 text-sm outline-none focus:border-indigo-400"
          >
            <option value="all">All Status</option>
            <option value="DRAFT">Draft</option>
            <option value="POSTED">Posted</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg text-gray-500 border border-gray-200 bg-gray-50 px-3 text-sm outline-none focus:border-indigo-400"
            aria-label="From date"
          />

          <input
            type="date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg text-gray-500 border border-gray-200 bg-gray-50 px-3 text-sm outline-none focus:border-indigo-400"
            aria-label="To date"
          />

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 text-sm text-gray-600 hover:bg-gray-50"
          >
            <RefreshCw size={15} />
            Reset
          </button>
        </div>
      </div>

      {/* PURCHASE TABLE */}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              All Purchases
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {pagination.total} purchase records
            </p>
          </div>

          <button
            onClick={fetchPurchases}
            disabled={loading}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-indigo-600"
            aria-label="Refresh purchases"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left">
            <thead>
              <tr className="bg-gray-50 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-5 py-4">Purchase reference</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">Supplier</th>
                <th className="px-4 py-4">Supplier invoice</th>
                <th className="px-4 py-4 text-center">Products</th>
                <th className="px-4 py-4 text-center">Cases</th>
                <th className="px-4 py-4 text-center">Units</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4 text-right">Subtotal</th>
                <th className="px-4 py-4 text-right">Discount</th>
                <th className="px-5 py-4 text-right">Total</th>
                <th className="pl-2 pr-4 py-4 text-center">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center">
                    <Loader2 className="mx-auto animate-spin text-indigo-600" />
                    <p className="mt-2 text-sm text-gray-500">
                      Loading purchases...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center text-sm text-red-600">
                    {error}
                    <button
                      onClick={fetchPurchases}
                      className="ml-2 font-semibold underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : purchases.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center">
                    <Package size={32} className="mx-auto text-gray-300" />
                    <p className="mt-3 text-sm font-medium text-gray-700">
                      No purchases found
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Add a purchase or change your filters.
                    </p>
                  </td>
                </tr>
              ) : (
                purchases.map((purchase) => (
                  <tr
                    key={purchase.id}
                    onClick={() => setSelectedPurchase(purchase)}
                    className="cursor-pointer transition hover:bg-indigo-50/40"
                  >
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-800">
                        #{purchase.purchaseNumber}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {formatDate(purchase.purchaseDate)}
                    </td>

                    <td className="px-4 py-4 text-sm font-medium text-gray-700">
                      {purchase.supplierName}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {purchase.supplierInvoiceNo || "-"}
                    </td>

                    <td className="px-4 py-4 text-center text-sm text-gray-600">
                      {purchase.itemCount}
                    </td>

                    <td className="px-4 py-4 text-center text-sm text-gray-600">
                      {purchase.totalCases}
                    </td>

                    <td className="px-4 py-4 text-center text-sm text-gray-600">
                      {purchase.totalUnits}
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={purchase.status} />
                    </td>

                    <td className="px-4 py-4 text-right text-sm text-gray-600">
                      {money(purchase.subtotal)}
                    </td>

                    <td className="px-4 py-4 text-right text-sm text-gray-600">
                      {money(purchase.discount)}
                    </td>

                    <td className="px-5 py-4 text-right text-sm font-semibold text-gray-800">
                      {money(purchase.totalAmount)}
                    </td>
                    <td
                className="px-5 py-4 text-center"
                onClick={(event) => event.stopPropagation()}
                >
                {purchase.status === "DRAFT" ? (
                    <Link
                    href={`/purchases/new?id=${purchase.id}`}
                    className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
                    >
                    Edit
                    </Link>
                ) : (
                    <span className="text-xs text-gray-400">-</span>
                )}
                </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}

        {!loading && !error && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row">
            <p className="text-xs text-gray-500">
            Showing{" "}
            <span className="font-medium text-gray-700">
                {pagination.total === 0
                ? 0
                : (pagination.page - 1) * pagination.limit + 1}
                {" - "}
                {Math.min(
                pagination.page * pagination.limit,
                pagination.total,
                )}
            </span>{" "}
            of{" "}
            <span className="font-medium text-gray-700">
                {pagination.total}
            </span>{" "}
            purchases
            </p>

            <div className="flex items-center gap-2">
            <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ChevronLeft size={15} />
                Previous
            </button>

            <span className="px-2 text-xs text-gray-500">
                Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
            </span>

            <button
                type="button"
                disabled={
                page >= pagination.totalPages ||
                pagination.totalPages === 0
                }
                onClick={() => setPage((current) => current + 1)}
                className="flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
                Next
                <ChevronRight size={15} />
            </button>
            </div>
        </div>
        )}
        </div>

      {/* DETAILS OVERLAY */}

      {selectedPurchase && (
        <PurchaseDetailsModal
          purchaseId={selectedPurchase.id}
          onClose={() => setSelectedPurchase(null)}
        />
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  highlight = false,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-5 ${
        highlight
          ? "border-indigo-100 bg-indigo-50"
          : "border-gray-200 bg-white"
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500">{title}</p>
          <h3
            className={`mt-2 text-2xl font-bold ${
              highlight ? "text-indigo-600" : "text-gray-900"
            }`}
          >
            {typeof value === "number" ? value.toLocaleString("en-LK") : value}
          </h3>
        </div>

        <div className="rounded-lg bg-white p-2.5 text-indigo-600">
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    POSTED: "bg-emerald-50 text-emerald-700",
    DRAFT: "bg-amber-50 text-amber-700",
    CANCELLED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        styles[status] ?? "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}