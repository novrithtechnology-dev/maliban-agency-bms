
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Printer,
  FileText,
  Users,
  TrendingUp,
  Banknote,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Eye,
  X,
  CalendarDays,
  MapPin,
  Route,
  Tag,
  RotateCcw,
  CreditCard,
  Wallet,
  Landmark,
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

interface ExternalSale {
  id: string;
  summaryNumber: string;
  summaryDate: string;
  areaName: string | null;
  routeName: string | null;
  notes?: string | null;
  items?: ExternalSaleItem[];
  dealerCount?: number;
  grossSale?: string | number;
  discount?: string | number;
  marketReturn?: string | number;
  netSale?: string | number;
  creditGiven?: string | number;
  cashCollection?: string | number;
  chequeAmount?: string | number;
}

interface ExternalSaleSummary {
  totalSummaries: number;
  totalDealerEntries: number;
  totalGrossSale: string;
  totalDiscount: string;
  totalMarketReturn: string;
  totalNetSale: string;
  totalCreditGiven: string;
  totalCashCollection: string;
  totalChequeAmount: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// -----------------------------------------------------------------------------
// Initial Values
// -----------------------------------------------------------------------------

const initialSummary: ExternalSaleSummary = {
  totalSummaries: 0,
  totalDealerEntries: 0,
  totalGrossSale: "0",
  totalDiscount: "0",
  totalMarketReturn: "0",
  totalNetSale: "0",
  totalCreditGiven: "0",
  totalCashCollection: "0",
  totalChequeAmount: "0",
};

const initialPagination: Pagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function numeric(value: string | number | null | undefined): number {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function money(value: string | number) {
  return `LKR ${numeric(value).toLocaleString("en-LK", {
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

function getGrossSale(sale: ExternalSale) {
  return numeric(
    sale.grossSale ??
      sale.items?.reduce(
        (sum, item) => sum + numeric(item.grossSale),
        0,
      ),
  );
}

function getNetSale(sale: ExternalSale) {
  return numeric(
    sale.netSale ??
      sale.items?.reduce(
        (sum, item) => sum + numeric(item.netSale),
        0,
      ),
  );
}

function getDealerCount(sale: ExternalSale) {
  return sale.dealerCount ?? sale.items?.length ?? 0;
}

// -----------------------------------------------------------------------------
// Main Component
// -----------------------------------------------------------------------------

export default function ExternalSalesPage() {
  const [sales, setSales] = useState<ExternalSale[]>([]);
  const [summary, setSummary] =
    useState<ExternalSaleSummary>(initialSummary);

  const [pagination, setPagination] =
    useState<Pagination>(initialPagination);

  // Filters
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("thisMonth");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Pagination
  const [page, setPage] = useState(1);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState("");

  // Details modal
  const [selectedSale, setSelectedSale] =
    useState<ExternalSale | null>(null);

  const [loadingDetails, setLoadingDetails] = useState(false);

  // ---------------------------------------------------------------------------
  // Fetch External Sales List
  // ---------------------------------------------------------------------------

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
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
        `/api/v1/external-sales?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load external sales.",
        );
      }

      const data = result.data ?? {};

      setSales(data.summaries ?? []);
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
  }, [page, search, fromDate, toDate]);

  // ---------------------------------------------------------------------------
  // Fetch External Sales Dashboard Statistics
  // ---------------------------------------------------------------------------

  const fetchExternalSalesStats = useCallback(async () => {
    try {
      setStatsLoading(true);

      const params = new URLSearchParams({
        period,
      });

      const response = await fetch(
        `/api/v1/external-sales/summary?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            "Failed to load External Sales statistics.",
        );
      }

      setSummary(result.data ?? initialSummary);
    } catch (err) {
      console.error(
        "External Sales statistics loading failed:",
        err,
      );
    } finally {
      setStatsLoading(false);
    }
  }, [period]);

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSales();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchSales]);

  useEffect(() => {
    fetchExternalSalesStats();
  }, [fetchExternalSalesStats]);

  // ---------------------------------------------------------------------------
  // Reset Filters
  // ---------------------------------------------------------------------------

  function resetFilters() {
    setSearch("");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  // ---------------------------------------------------------------------------
  // Open Details
  // ---------------------------------------------------------------------------

  async function openDetails(sale: ExternalSale) {
    try {
      setSelectedSale(sale);
      setLoadingDetails(true);

      const response = await fetch(
        `/api/v1/external-sales/${encodeURIComponent(sale.id)}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load summary details.",
        );
      }

      setSelectedSale(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load summary details.",
      );

      setSelectedSale(null);
    } finally {
      setLoadingDetails(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Print
  // ---------------------------------------------------------------------------

  function handlePrint() {
    printDocument({
      title: "External Sales Summary List",
      date: new Date().toLocaleDateString("en-GB"),
      columns: [
        { key: "summaryNumber", label: "Summary No" },
        { key: "summaryDate", label: "Date" },
        { key: "areaName", label: "Area" },
        { key: "routeName", label: "Route" },
        {
          key: "dealerCount",
          label: "Dealers",
          align: "right",
        },
        {
          key: "grossSale",
          label: "Gross Sale",
          align: "right",
        },
        {
          key: "netSale",
          label: "Net Sale",
          align: "right",
        },
      ],
      rows: sales.map((sale) => ({
        summaryNumber: sale.summaryNumber,
        summaryDate: formatDate(sale.summaryDate),
        areaName: sale.areaName || "-",
        routeName: sale.routeName || "-",
        dealerCount: getDealerCount(sale),
        grossSale: money(getGrossSale(sale)),
        netSale: money(getNetSale(sale)),
      })),
    });
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            External Sales Dashboard
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage dealer bills, external sales collections and summaries.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handlePrint}
            disabled={sales.length === 0 || loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Printer size={16} />
            Print
          </button>

          <Link
            href="/external-sales/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={17} />
            Add Summary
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

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <SummaryCard
          title="Total Summaries"
          value={
            statsLoading
              ? "Loading..."
              : Number(summary.totalSummaries).toLocaleString("en-LK")
          }
          description="Total external sales records"
          icon={FileText}
        />

        <SummaryCard
          title="Dealer Entries"
          value={
            statsLoading
              ? "Loading..."
              : Number(summary.totalDealerEntries).toLocaleString("en-LK")
          }
          description="Total dealer bill entries"
          icon={Users}
        />

        <SummaryCard
          title="Gross Sales"
          value={
            statsLoading
              ? "Loading..."
              : money(summary.totalGrossSale)
          }
          description="Total gross sales"
          icon={TrendingUp}
        />

        <SummaryCard
          title="Total Discounts"
          value={
            statsLoading
              ? "Loading..."
              : money(summary.totalDiscount)
          }
          description="Total discounts given"
          icon={Tag}
        />

        <SummaryCard
          title="Market Returns"
          value={
            statsLoading
              ? "Loading..."
              : money(summary.totalMarketReturn)
          }
          description="Total market returns"
          icon={RotateCcw}
        />

        <SummaryCard
          title="Net Sales"
          value={
            statsLoading
              ? "Loading..."
              : money(summary.totalNetSale)
          }
          description="Sales after discounts and returns"
          icon={Banknote}
          highlight
        />

        <SummaryCard
          title="Credit Given"
          value={
            statsLoading
              ? "Loading..."
              : money(summary.totalCreditGiven)
          }
          description="Total credit given to dealers"
          icon={CreditCard}
        />

        <SummaryCard
          title="Cash Collection"
          value={
            statsLoading
              ? "Loading..."
              : money(summary.totalCashCollection)
          }
          description="Total cash collected"
          icon={Wallet}
        />

        <SummaryCard
          title="Cheque Amount"
          value={
            statsLoading
              ? "Loading..."
              : money(summary.totalChequeAmount)
          }
          description="Total cheque collections"
          icon={Landmark}
        />

      </div>

      {/* FILTERS */}

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.5fr_1fr_1fr_auto]">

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
              placeholder="Search summary / area / route"
              className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>

          <input
            type="date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-600 outline-none focus:border-indigo-400"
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
            className="h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-600 outline-none focus:border-indigo-400"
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

      {/* TABLE */}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              All External Sales
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {pagination.total} summary records
            </p>
          </div>

          <button
            type="button"
            onClick={fetchSales}
            disabled={loading}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-indigo-600"
            aria-label="Refresh external sales"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left">

            <thead>
              <tr className="bg-gray-50 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-5 py-4">Summary Reference</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">Area</th>
                <th className="px-4 py-4">Route</th>
                <th className="px-4 py-4 text-center">Dealers</th>
                <th className="px-4 py-4 text-right">Gross Sale</th>
                <th className="px-5 py-4 text-right">Net Sale</th>
                <th className="px-5 py-4 text-center">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">

              {loading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <Loader2
                      className="mx-auto animate-spin text-indigo-600"
                      size={26}
                    />

                    <p className="mt-2 text-sm text-gray-500">
                      Loading external sales...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-16 text-center text-sm text-red-600"
                  >
                    {error}

                    <button
                      type="button"
                      onClick={fetchSales}
                      className="ml-2 font-semibold underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <FileText
                      size={32}
                      className="mx-auto text-gray-300"
                    />

                    <p className="mt-3 text-sm font-medium text-gray-700">
                      No external sales found
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Add a summary or change your filters.
                    </p>
                  </td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="transition hover:bg-indigo-50/40"
                  >
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-800">
                        #{sale.summaryNumber}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {formatDate(sale.summaryDate)}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-700">
                      {sale.areaName || "-"}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-700">
                      {sale.routeName || "-"}
                    </td>

                    <td className="px-4 py-4 text-center text-sm text-gray-600">
                      {getDealerCount(sale)}
                    </td>

                    <td className="px-4 py-4 text-right text-sm text-gray-600">
                      {money(getGrossSale(sale))}
                    </td>

                    <td className="px-5 py-4 text-right text-sm font-semibold text-gray-800">
                      {money(getNetSale(sale))}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <Link
                        type="button"
                         href={`/external-sales/${sale.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
                      >
                        <Eye size={14} />
                        View
                      </Link>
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
              summaries
            </p>

            <div className="flex items-center gap-2">

              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage((current) => current - 1)
                }
                className="flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Previous
              </button>

              <span className="px-2 text-xs text-gray-500">
                Page {pagination.page} of{" "}
                {Math.max(pagination.totalPages, 1)}
              </span>

              <button
                type="button"
                disabled={
                  page >= pagination.totalPages ||
                  pagination.totalPages === 0
                }
                onClick={() =>
                  setPage((current) => current + 1)
                }
                className="flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={15} />
              </button>

            </div>
          </div>
        )}

      </div>

    </div>
  );
}

// -----------------------------------------------------------------------------
// Summary Card
// -----------------------------------------------------------------------------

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
      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">
          <p className="text-xs font-medium text-gray-500">
            {title}
          </p>

          <h3
            className={`mt-2 break-words text-xl font-bold ${
              highlight
                ? "text-indigo-600"
                : "text-gray-900"
            }`}
          >
            {value}
          </h3>
        </div>

        <div className="shrink-0 rounded-lg bg-white p-2.5 text-indigo-600">
          <Icon size={19} />
        </div>

      </div>

      <p className="mt-3 text-xs text-gray-500">
        {description}
      </p>
    </div>
  );
}

