"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  Plus,
  Search,
  MoreVertical,
  Package,
  Layers3,
  AlertTriangle,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
} from "lucide-react";

interface Product {
  id: string;
  productName: string;
  sku: string;
  category: string | null;
  baseUnit: string;
  caseName: string | null;
  unitsPerCase: string;
  minimumStock: string;
  sellingPrice: string;
  isActive: boolean;
}

interface Category {
  id: string;
  categoryName: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Summary {
  totalProducts: number;
  totalCategories: number;
  inactiveProducts: number;
  lowStock: number;
}

interface ProductResponse {
  success: boolean;
  message: string;
  data: {
    products: Product[];
    pagination: Pagination;
    summary: Summary;
  };
}

interface OptionsResponse {
  success: boolean;
  data: {
    categories: Category[];
  };
}

const initialSummary: Summary = {
  totalProducts: 0,
  totalCategories: 0,
  inactiveProducts: 0,
  lowStock: 0,
};

export default function ProductsClient() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState(initialSummary);
  const [menuPosition, setMenuPosition] = useState<{
  top: number;
  left: number;
} | null>(null);

  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ==========================================
  // FETCH PRODUCT OPTIONS
  // ==========================================

  useEffect(() => {
    async function fetchOptions() {
      try {
        const response = await fetch("/api/v1/products/options");

        const result: OptionsResponse = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Unable to load product options.");
        }

        setCategories(result.data.categories);
      } catch (error) {
        console.error("Product options error:", error);
      }
    }

    fetchOptions();
  }, []);

  // ==========================================
  // FETCH PRODUCTS
  // ==========================================

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        status: "all",
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (categoryId) {
        params.set("categoryId", categoryId);
      }

      const response = await fetch(
        `/api/v1/products?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      const result: ProductResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load products.",
        );
      }

      setProducts(result.data.products);
      setPagination(result.data.pagination);
      setSummary(result.data.summary);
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
    fetchProducts();
  }, [fetchProducts]);

  // ==========================================
  // SEARCH
  // ==========================================

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);

    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }
  }

  // ==========================================
  // DELETE PRODUCT
  // ==========================================

  async function handleDelete() {
    if (!deleteProduct) return;

    setDeleting(true);

    try {
      const response = await fetch(
        `/api/v1/products/${deleteProduct.id}`,
        {
          method: "DELETE",
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to deactivate product.",
        );
      }

      setDeleteProduct(null);
      setActiveMenu(null);

      await fetchProducts();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong.",
      );
    } finally {
      setDeleting(false);
    }
  }

  // ==========================================
  // CURRENCY FORMAT
  // ==========================================

  function formatPrice(value: string) {
    return `LKR ${Number(value || 0).toLocaleString("en-LK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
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
            Products & Categories
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your product catalogue, units and categories.
          </p>
        </div>

        <Link
          href="/master-files/products/new"
          className="hidden md:inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          <Plus size={17} />
          Add Product
        </Link>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <SummaryCard
          title="Total Products"
          value={summary.totalProducts}
          subtitle="Active catalogue"
          icon={<Package size={19} />}
          color="indigo"
        />

        <SummaryCard
          title="Categories"
          value={summary.totalCategories}
          subtitle="Across product groups"
          icon={<Layers3 size={19} />}
          color="emerald"
        />

        <SummaryCard
          title="Low Stock"
          value={summary.lowStock}
          subtitle="Needs attention"
          icon={<AlertTriangle size={19} />}
          color="red"
        />

      </div>

      {/* FILTERS */}

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(200px,1fr)_220px]">

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search product name or SKU"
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

      {/* PRODUCT TABLE */}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">

        <div className="overflow-x-auto">

          <table className="w-full min-w-[950px] border-collapse text-left">

            <thead>
              <tr className="bg-gray-50">
                {[
                  "PRODUCT / SKU",
                  "CATEGORY",
                  "UNIT",
                  "CASE",
                  "UNIT PER CASE",
                  "SELLING PRICE",
                  "STATUS",
                  "",
                ].map((heading, index) => (
                  <th
                    key={index}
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
                  <td colSpan={8} className="py-16 text-center">
                    <Loader2
                      size={25}
                      className="mx-auto animate-spin text-indigo-600"
                    />

                    <p className="mt-3 text-sm text-gray-500">
                      Loading products...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <p className="text-sm text-red-600">{error}</p>

                    <button
                      onClick={fetchProducts}
                      className="mt-3 text-sm font-medium text-indigo-600 hover:underline"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center">
                    <Package
                      size={35}
                      className="mx-auto text-gray-300"
                    />

                    <h3 className="mt-3 text-sm font-semibold text-gray-800">
                      No products found
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Add a product or change your search filters.
                    </p>

                    <Link
                      href="/master-files/products/new"
                      className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline"
                    >
                      <Plus size={15} />
                      Add Product
                    </Link>
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr
                    key={product.id}
                    className="transition hover:bg-gray-50/70"
                  >

                    <td className="px-4 py-4">
                      <div className="text-sm font-semibold text-gray-800">
                        {product.productName}
                      </div>

                      <div className="mt-1 text-xs text-gray-400">
                        {product.sku}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {product.category || "-"}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {product.baseUnit}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-500">
                      {product.caseName || "-"}
                    </td>

                    <td className="px-4 py-4 text-sm text-gray-600">
                      {product.caseName
                        ? product.unitsPerCase
                        : "-"}
                    </td>

                    <td className="px-4 py-4 text-sm font-medium text-gray-700">
                      {formatPrice(product.sellingPrice)}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          product.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {product.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="relative px-4 py-4 text-right">
                    <button
                        type="button"
                        onClick={(event) => {
                            if (activeMenu === product.id) {
                            setActiveMenu(null);
                            setMenuPosition(null);
                            return;
                            }

                            const rect = event.currentTarget.getBoundingClientRect();

                            setMenuPosition({
                            top: rect.bottom + 5,
                            left: rect.right - 160,
                            });

                            setActiveMenu(product.id);
                        }}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        aria-label="Product actions"
                        >
                        <MoreVertical size={18} />
                    </button>

                      {activeMenu === product.id &&
                        menuPosition &&
                        createPortal(
                            <>
                            {/* Outside click overlay */}
                            <div
                                className="fixed inset-0 z-[9998]"
                                onClick={() => {
                                setActiveMenu(null);
                                setMenuPosition(null);
                                }}
                            />

                            {/* Dropdown */}
                            <div
                                className="fixed z-[9999] w-40 rounded-lg border border-gray-200 bg-white py-1 text-left shadow-xl"
                                style={{
                                top: menuPosition.top,
                                left: menuPosition.left,
                                }}
                            >
                                <Link
                                href={`/master-files/products/${product.id}/edit`}
                                onClick={() => {
                                    setActiveMenu(null);
                                    setMenuPosition(null);
                                }}
                                className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                                >
                                <Pencil size={15} />
                                Edit Product
                                </Link>

                                {product.isActive && (
                                <button
                                    type="button"
                                    onClick={() => {
                                    setDeleteProduct(product);
                                    setActiveMenu(null);
                                    setMenuPosition(null);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
                                >
                                    <Trash2 size={15} />
                                    Deactivate
                                </button>
                                )}
                            </div>
                            </>,
                            document.body,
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

      {/* DELETE CONFIRMATION */}

      {deleteProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">

          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">

            <div className="flex items-start justify-between">

              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50">
                <Trash2 size={20} className="text-red-600" />
              </div>

              <button
                type="button"
                onClick={() => setDeleteProduct(null)}
                disabled={deleting}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X size={19} />
              </button>

            </div>

            <h2 className="mt-4 text-lg font-semibold text-gray-900">
              Deactivate Product?
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              Are you sure you want to deactivate{" "}
              <span className="font-semibold text-gray-800">
                {deleteProduct.productName}
              </span>
              ? This product will no longer appear in the active catalogue.
            </p>

            <div className="mt-6 flex justify-end gap-3">

              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteProduct(null)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && (
                  <Loader2 size={15} className="animate-spin" />
                )}

                Deactivate
              </button>

            </div>

          </div>

        </div>
      )}
        <Link
          href="/master-files/products/new"
          className="md:hidden inline-flex w-full md:w-auto h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          <Plus size={17} />
          Add Product
        </Link>
    </div>
  );
}

// ==========================================
// SUMMARY CARD
// ==========================================

function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  color: "indigo" | "emerald" | "red";
}) {
  const colors = {
    indigo: {
      icon: "bg-indigo-50 text-indigo-600",
      subtitle: "text-indigo-600",
    },
    emerald: {
      icon: "bg-emerald-50 text-emerald-600",
      subtitle: "text-emerald-600",
    },
    red: {
      icon: "bg-red-50 text-red-600",
      subtitle: "text-red-600",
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
        {value.toLocaleString()}
      </h3>

      <p className={`mt-1 text-[11px] font-medium ${colors[color].subtitle}`}>
        {subtitle}
      </p>

    </div>
  );
}