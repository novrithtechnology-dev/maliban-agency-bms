
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Package,
  Wallet,
  AlertTriangle,
  PackageX,
  MoreVertical,
  RefreshCw,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Boxes,
  History,
  X,
  ArrowDownToLine,
  ArrowUpFromLine,
} from "lucide-react";

interface InventoryItem {
  productId: string;
  productName: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  unitId: string;
  unitName: string;
  quantity: string;
  minimumStock: string;
  averageCost: string;
  stockValue: string;
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
}

interface Category {
  id: string;
  categoryName: string;
}

interface InventorySummary {
  stockItems: number;
  stockValue: string;
  lowStock: number;
  outOfStock: number;
}

interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

interface InventoryTransaction {
  id: string;
  transactionType: string;
  referenceType: string | null;
  referenceId: string | null;
  quantityIn: string;
  quantityOut: string;
  unitCost: string | null;
  totalCost: string | null;
  balanceAfter: string;
  notes: string | null;
  createdAt: string;
  createdById: string | null;
}

const initialSummary: InventorySummary = {
  stockItems: 0,
  stockValue: "0",
  lowStock: 0,
  outOfStock: 0,
};

const initialPagination: Pagination = {
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 0,
};

function formatNumber(value: string | number) {
  return Number(value || 0).toLocaleString("en-LK", {
    maximumFractionDigits: 2,
  });
}

function formatMoney(value: string | number) {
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

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState(initialSummary);
  const [pagination, setPagination] = useState(initialPagination);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedProduct, setSelectedProduct] =
    useState<InventoryItem | null>(null);

  const [transactions, setTransactions] =
    useState<InventoryTransaction[]>([]);
  const [transactionPagination, setTransactionPagination] =
    useState(initialPagination);
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [transactionError, setTransactionError] = useState("");

  // ==========================================
  // FETCH CATEGORIES
  // ==========================================

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await fetch("/api/v1/products/options", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Unable to load categories.");
        }

        setCategories(result.data.categories ?? []);
      } catch (error) {
        console.error("Inventory category error:", error);
      }
    }

    fetchCategories();
  }, []);

  // ==========================================
  // FETCH INVENTORY SUMMARY
  // ==========================================

  const fetchSummary = useCallback(async () => {
    try {
      setSummaryLoading(true);

      const response = await fetch("/api/v1/inventory/summary", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load inventory summary.",
        );
      }

      setSummary(result.data);
    } catch (error) {
      console.error("Inventory summary error:", error);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  // ==========================================
  // FETCH INVENTORY
  // ==========================================

  const fetchInventory = useCallback(async () => {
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

      if (categoryId) {
        params.set("categoryId", categoryId);
      }

      const response = await fetch(
        `/api/v1/inventory?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load inventory.",
        );
      }

      setItems(result.data.items ?? []);
      setPagination(result.data.pagination ?? initialPagination);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId]);

  useEffect(() => {
    const timer = setTimeout(fetchInventory, 300);

    return () => clearTimeout(timer);
  }, [fetchInventory]);

  // ==========================================
  // REFRESH
  // ==========================================

  async function handleRefresh() {
    await Promise.all([
      fetchInventory(),
      fetchSummary(),
    ]);
  }

  // ==========================================
  // STOCK TRANSACTIONS
  // ==========================================

  const fetchTransactions = useCallback(
    async (productId: string, currentPage: number) => {
      try {
        setTransactionLoading(true);
        setTransactionError("");

        const params = new URLSearchParams({
          page: String(currentPage),
          limit: "10",
        });

        const response = await fetch(
          `/api/v1/inventory/${productId}/transactions?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load stock history.",
          );
        }

        setTransactions(result.data.items ?? []);
        setTransactionPagination(
          result.data.pagination ?? initialPagination,
        );
      } catch (error) {
        setTransactionError(
          error instanceof Error
            ? error.message
            : "Something went wrong.",
        );
      } finally {
        setTransactionLoading(false);
      }
    },
    [],
  );

  function openStockHistory(product: InventoryItem) {
    setSelectedProduct(product);
    setTransactionPage(1);
    setTransactions([]);
    fetchTransactions(product.productId, 1);
  }

  useEffect(() => {
    if (!selectedProduct) return;

    fetchTransactions(selectedProduct.productId, transactionPage);
  }, [selectedProduct, transactionPage, fetchTransactions]);

  // ==========================================
  // STATUS BADGE
  // ==========================================

  function StockStatus({ status }: { status: InventoryItem["status"] }) {
    const styles = {
      IN_STOCK: "bg-emerald-50 text-emerald-700",
      LOW_STOCK: "bg-amber-50 text-amber-700",
      OUT_OF_STOCK: "bg-red-50 text-red-700",
    };

    const labels = {
      IN_STOCK: "In stock",
      LOW_STOCK: "Low stock",
      OUT_OF_STOCK: "Out of stock",
    };

    return (
      <span
        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
      >
        {labels[status]}
      </span>
    );
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-full space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Inventory
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Monitor stock levels updated from purchase and POS transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || summaryLoading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading || summaryLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          title="Stock Items"
          value={summary.stockItems}
          description="Across all categories"
          icon={<Package size={19} />}
          color="indigo"
          loading={summaryLoading}
        />

        <SummaryCard
          title="Stock Value"
          value={formatMoney(summary.stockValue)}
          description="Current valuation"
          icon={<Wallet size={19} />}
          color="emerald"
          loading={summaryLoading}
        />

        <SummaryCard
          title="Low Stock"
          value={summary.lowStock}
          description="Below reorder level"
          icon={<AlertTriangle size={19} />}
          color="amber"
          loading={summaryLoading}
        />

        <SummaryCard
          title="Out of Stock"
          value={summary.outOfStock}
          description="Requires restocking"
          icon={<PackageX size={19} />}
          color="red"
          loading={summaryLoading}
        />

      </div>

      {/* FILTERS */}

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(200px,1.5fr)_220px]">

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search product or SKU"
              className="h-10 w-full rounded-lg border border-transparent bg-gray-50 pl-10 pr-4 text-sm text-gray-700 outline-none transition focus:border-indigo-300 focus:bg-white"
            />
          </div>

          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-transparent bg-gray-50 px-3 text-sm text-gray-600 outline-none focus:border-indigo-300 focus:bg-white"
          >
            <option value="">All Categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.categoryName}
              </option>
            ))}
          </select>

        </div>
      </div>

      {/* INVENTORY TABLE */}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Inventory Overview
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {pagination.totalItems.toLocaleString()} stock records
            </p>
          </div>

          <button
            type="button"
            onClick={fetchInventory}
            disabled={loading}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-indigo-600"
            aria-label="Refresh inventory"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] border-collapse text-left">

            <thead>
              <tr className="bg-gray-50">
                {[
                  "PRODUCT",
                  "SKU",
                  "ON HAND",
                  "UNIT",
                  "REORDER LEVEL",
                  "STOCK STATUS",
                  "ACTION",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-4 text-[10px] font-semibold tracking-wide text-gray-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">

              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <Loader2
                      size={25}
                      className="mx-auto animate-spin text-indigo-600"
                    />

                    <p className="mt-3 text-sm text-gray-500">
                      Loading inventory...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <p className="text-sm text-red-600">{error}</p>

                    <button
                      type="button"
                      onClick={fetchInventory}
                      className="mt-3 text-sm font-medium text-indigo-600 hover:underline"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <Boxes
                      size={35}
                      className="mx-auto text-gray-300"
                    />

                    <h3 className="mt-3 text-sm font-semibold text-gray-800">
                      No inventory records found
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Purchase products or change your search filters.
                    </p>
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.productId}
                    className="transition hover:bg-gray-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-gray-800">
                        {item.productName}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {item.categoryName}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {item.sku}
                    </td>

                    <td className="px-4 py-4 text-sm font-semibold text-gray-700">
                      {formatNumber(item.quantity)}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {item.unitName}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {formatNumber(item.minimumStock)}
                    </td>

                    <td className="px-4 py-4">
                      <StockStatus status={item.status} />
                    </td>

                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => openStockHistory(item)}
                        className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
                      >
                        <History size={15} />
                        History
                      </button>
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
                {pagination.totalItems === 0
                  ? 0
                  : (pagination.page - 1) * pagination.limit + 1}
                {" - "}
                {Math.min(
                  pagination.page * pagination.limit,
                  pagination.totalItems,
                )}
              </span>{" "}
              of{" "}
              <span className="font-medium text-gray-700">
                {pagination.totalItems}
              </span>{" "}
              products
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

      {/* STOCK HISTORY MODAL */}

      {selectedProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">

          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">

            <div className="flex items-start justify-between border-b border-gray-100 p-5">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Stock Movement History
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {selectedProduct.productName} · {selectedProduct.sku}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100"
                aria-label="Close stock history"
              >
                <X size={19} />
              </button>
            </div>

            <div className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-left">

                <thead>
                  <tr className="bg-gray-50">
                    {[
                      "DATE",
                      "TYPE",
                      "IN",
                      "OUT",
                      "BALANCE",
                      "REFERENCE",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-[10px] font-semibold tracking-wide text-gray-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">

                  {transactionLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center">
                        <Loader2
                          size={24}
                          className="mx-auto animate-spin text-indigo-600"
                        />

                        <p className="mt-2 text-sm text-gray-500">
                          Loading stock movements...
                        </p>
                      </td>
                    </tr>
                  ) : transactionError ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-sm text-red-600">
                        {transactionError}
                      </td>
                    </tr>
                  ) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-sm text-gray-500">
                        No stock movements found.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((transaction) => (
                      <tr key={transaction.id} className="hover:bg-gray-50">

                        <td className="px-4 py-4 text-xs text-gray-600">
                          {formatDate(transaction.createdAt)}
                        </td>

                        <td className="px-4 py-4">
                          <span className="text-xs font-medium text-gray-700">
                            {transaction.transactionType.replaceAll("_", " ")}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-xs font-medium text-emerald-600">
                          {Number(transaction.quantityIn) > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <ArrowDownToLine size={13} />
                              {formatNumber(transaction.quantityIn)}
                            </span>
                          ) : "-"}
                        </td>

                        <td className="px-4 py-4 text-xs font-medium text-red-600">
                          {Number(transaction.quantityOut) > 0 ? (
                            <span className="inline-flex items-center gap-1">
                              <ArrowUpFromLine size={13} />
                              {formatNumber(transaction.quantityOut)}
                            </span>
                          ) : "-"}
                        </td>

                        <td className="px-4 py-4 text-xs font-semibold text-gray-800">
                          {formatNumber(transaction.balanceAfter)}
                        </td>

                        <td className="px-4 py-4 text-xs text-gray-500">
                          {transaction.notes || transaction.referenceType || "-"}
                        </td>

                      </tr>
                    ))
                  )}

                </tbody>
              </table>
            </div>

            {!transactionLoading && !transactionError && (
              <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">

                <p className="text-xs text-gray-500">
                  {transactionPagination.totalItems} transactions
                </p>

                <div className="flex items-center gap-2">

                  <button
                    type="button"
                    disabled={transactionPage <= 1}
                    onClick={() => setTransactionPage((current) => current - 1)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-600 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span className="text-xs text-gray-500">
                    {transactionPagination.page} / {Math.max(transactionPagination.totalPages, 1)}
                  </span>

                  <button
                    type="button"
                    disabled={
                      transactionPage >= transactionPagination.totalPages ||
                      transactionPagination.totalPages === 0
                    }
                    onClick={() => setTransactionPage((current) => current + 1)}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-600 disabled:opacity-40"
                  >
                    Next
                  </button>

                </div>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

// ==========================================
// SUMMARY CARD
// ==========================================

function SummaryCard({
  title,
  value,
  description,
  icon,
  color,
  loading,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ReactNode;
  color: "indigo" | "emerald" | "amber" | "red";
  loading: boolean;
}) {
  const colors = {
    indigo: {
      icon: "bg-indigo-50 text-indigo-600",
      description: "text-indigo-600",
    },
    emerald: {
      icon: "bg-emerald-50 text-emerald-600",
      description: "text-emerald-600",
    },
    amber: {
      icon: "bg-amber-50 text-amber-600",
      description: "text-amber-600",
    },
    red: {
      icon: "bg-red-50 text-red-600",
      description: "text-red-600",
    },
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">

      <div className="flex items-center justify-between">

        <p className="text-xs font-medium text-gray-500">
          {title}
        </p>

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${colors[color].icon}`}
        >
          {icon}
        </div>

      </div>

      <h3 className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
        {loading ? (
          <span className="inline-block h-7 w-20 animate-pulse rounded bg-gray-100" />
        ) : (
          value
        )}
      </h3>

      <p className={`mt-1 text-[11px] font-medium ${colors[color].description}`}>
        {description}
      </p>

    </div>
  );
}
