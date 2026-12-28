
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Printer,
  Package,
  FileText,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  TrendingUp,
  RotateCcw,
} from "lucide-react";
import { printDocument } from "@/lib/print/print-template";

interface LoadingSummary {
  id: string;
  summaryNumber: string;
  salesRepName: string;
  invoiceNumbers: string | null;
  invoiceDate: string;
  itemCount: number;
  totalSalesAmount: string;
  totalReturnAmount: string;
  netSalesAmount: string;
  status: string;
}

interface Summary {
  totalSummaries: number;
  draftSummaries: number;
  postedSummaries: number;
  totalSalesAmount: string;
  totalReturnAmount: string;
  netSalesAmount: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const initialSummary: Summary = {
  totalSummaries: 0,
  draftSummaries: 0,
  postedSummaries: 0,
  totalSalesAmount: "0",
  totalReturnAmount: "0",
  netSalesAmount: "0",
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

export default function LoadingSummariesPage() {
  const [summaries, setSummaries] = useState<LoadingSummary[]>([]);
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

  const fetchSummaries = useCallback(async () => {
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
        `/api/v1/loading-summaries?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to load Loading Summaries.",
        );
      }

      const data = result.data ?? {};

      setSummaries(data.summaries ?? []);
    //   setSummary(data.summary ?? initialSummary);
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

  const fetchLoadingSummaryStats = useCallback(async () => {
  try {
    const params = new URLSearchParams({
      period,
    });

    const response = await fetch(
      `/api/v1/loading-summaries/summary?${params.toString()}`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Failed to load Loading Summary statistics.",
      );
    }

    setSummary(result.data ?? initialSummary);
  } catch (err) {
    console.error("Loading Summary statistics loading failed:", err);
  }
}, [period]);

useEffect(() => {
  fetchLoadingSummaryStats();
}, [fetchLoadingSummaryStats]);

  useEffect(() => {
    const timer = setTimeout(fetchSummaries, 300);
    return () => clearTimeout(timer);
  }, [fetchSummaries]);

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  function handlePrint() {
    printDocument({
      title: "Loading Summary List",
      date: new Date().toLocaleDateString(),
      columns: [
        { key: "summaryNumber", label: "Summary No" },
        { key: "invoiceDate", label: "Date" },
        { key: "salesRepName", label: "Sales Representative" },
        { key: "invoiceNumbers", label: "Invoice Numbers" },
        { key: "itemCount", label: "Products", align: "right" },
        { key: "totalSalesAmount", label: "Sales", align: "right" },
        { key: "totalReturnAmount", label: "Returns", align: "right" },
        { key: "netSalesAmount", label: "Net Sales", align: "right" },
        { key: "status", label: "Status" },
      ],
      rows: summaries.map((item) => ({
        summaryNumber: item.summaryNumber,
        invoiceDate: formatDate(item.invoiceDate),
        salesRepName: item.salesRepName,
        invoiceNumbers: item.invoiceNumbers || "-",
        itemCount: item.itemCount,
        totalSalesAmount: money(item.totalSalesAmount),
        totalReturnAmount: money(item.totalReturnAmount),
        netSalesAmount: money(item.netSalesAmount),
        status: item.status,
      })),
    });
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Loading Summary
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage daily sales representative loading, returns, and stock deductions.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
          >
            <Printer size={16} />
            Print
          </button>

          <Link
            href="/loading-summaries/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={17} />
            Add Loading Summary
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
          value={summary.totalSummaries}
          description="All recorded loading summaries"
          icon={FileText}
        />

        <SummaryCard
          title="Draft Summaries"
          value={summary.draftSummaries}
          description="Waiting for end-of-day posting"
          icon={Package}
        />

        <SummaryCard
          title="Posted Summaries"
          value={summary.postedSummaries}
          description="Inventory deductions completed"
          icon={TrendingUp}
          highlight
        />

        <SummaryCard
          title="Total Sales"
          value={money(summary.totalSalesAmount)}
          description="Posted invoice sales"
          icon={TrendingUp}
          isMoney
        />

        <SummaryCard
          title="Total Returns"
          value={money(summary.totalReturnAmount)}
          description="Posted returned sales value"
          icon={RotateCcw}
          isMoney
        />

        <SummaryCard
          title="Net Sales"
          value={money(summary.netSalesAmount)}
          description="Sales after returns"
          icon={TrendingUp}
          highlight
          isMoney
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
              placeholder="Search summary / invoice / sales rep"
              className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm text-gray-700 outline-none focus:border-indigo-400 focus:bg-white"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-700 outline-none focus:border-indigo-400"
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
            className="h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-500 outline-none focus:border-indigo-400"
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
            className="h-11 rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-500 outline-none focus:border-indigo-400"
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
              All Loading Summaries
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {pagination.total} loading summary records
            </p>
          </div>

          <button
            type="button"
            onClick={fetchSummaries}
            disabled={loading}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-indigo-600"
            aria-label="Refresh loading summaries"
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
                <th className="px-5 py-4">Summary Reference</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">Sales Representative</th>
                <th className="px-4 py-4">Invoice Numbers</th>
                <th className="px-4 py-4 text-center">Products</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4 text-right">Sales</th>
                <th className="px-4 py-4 text-right">Returns</th>
                <th className="px-5 py-4 text-right">Net Sales</th>
                <th className="px-5 py-4 text-center">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center">
                    <Loader2 className="mx-auto animate-spin text-indigo-600" />
                    <p className="mt-2 text-sm text-gray-500">
                      Loading summaries...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-sm text-red-600">
                    {error}
                    <button
                      type="button"
                      onClick={fetchSummaries}
                      className="ml-2 font-semibold underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : summaries.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center">
                    <FileText size={32} className="mx-auto text-gray-300" />
                    <p className="mt-3 text-sm font-medium text-gray-700">
                      No loading summaries found
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Add a loading summary or change your filters.
                    </p>
                  </td>
                </tr>
              ) : (
                summaries.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-indigo-50/40"
                  >
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-800">
                        #{item.summaryNumber}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {formatDate(item.invoiceDate)}
                    </td>

                    <td className="px-4 py-4 text-sm font-medium text-gray-700">
                      {item.salesRepName}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {item.invoiceNumbers || "-"}
                    </td>

                    <td className="px-4 py-4 text-center text-sm text-gray-600">
                      {item.itemCount}
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="px-4 py-4 text-right text-sm text-gray-600">
                      {money(item.totalSalesAmount)}
                    </td>

                    <td className="px-4 py-4 text-right text-sm text-gray-600">
                      {money(item.totalReturnAmount)}
                    </td>

                    <td className="px-5 py-4 text-right text-sm font-semibold text-gray-800">
                      {money(item.netSalesAmount)}
                    </td>

                    <td className="px-5 py-4 text-center">
                      {item.status === "DRAFT" ? (
                        <Link
                          href={`/loading-summaries/new?id=${item.id}`}
                          className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
                        >
                          Edit
                        </Link>
                      ) : (
                        <Link
                          href={`/loading-summaries/${item.id}`}
                          className="inline-flex items-center rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                        >
                          View
                        </Link>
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
              summaries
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
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  highlight = false,
  isMoney = false,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  highlight?: boolean;
  isMoney?: boolean;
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
          <p className="text-xs font-medium text-gray-500">{title}</p>
          <h3
            className={`mt-2 break-words text-xl font-bold ${
              highlight ? "text-indigo-600" : "text-gray-900"
            }`}
          >
            {isMoney
              ? value
              : Number(value).toLocaleString("en-LK")}
          </h3>
        </div>

        <div className="shrink-0 rounded-lg bg-white p-2.5 text-indigo-600">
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
