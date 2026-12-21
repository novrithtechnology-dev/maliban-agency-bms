"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
  name: string;
  sku: string;
  sellingPrice: number | string;
  unitsPerCase: number;
  isActive: boolean;

  category?: {
    id: string;
    name: string;
  } | null;

  unit?: {
    id: string;
    name: string;
  } | null;

  case?: {
    id: string;
    name: string;
  } | null;
}

interface Category {
  id: string;
  name: string;
}

interface ProductSummary {
  totalProducts: number;
  totalCategories: number;
  lowStock: number;
}

interface ProductResponse {
  products: Product[];
  summary: ProductSummary;
  totalPages: number;
  currentPage: number;
}

const initialSummary: ProductSummary = {
  totalProducts: 0,
  totalCategories: 0,
  lowStock: 0,
};

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState(initialSummary);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProducts = useCallback(async () => {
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
        `/api/v1/products?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to load products."
        );
      }

      /*
       * Expected API response:
       *
       * {
       *   products: [],
       *   summary: {
       *     totalProducts: 0,
       *     totalCategories: 0,
       *     lowStock: 0
       *   },
       *   totalPages: 1,
       *   currentPage: 1
       * }
       *
       * Map these properties to the actual service response
       * if your API uses a different response structure.
       */

      const data: ProductResponse = result.data ?? result;

      setProducts(data.products ?? []);
      setSummary(data.summary ?? initialSummary);
      setTotalPages(data.totalPages ?? 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryId]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch(
        "/api/v1/products/options",
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) return;

      const data = result.data ?? result;

      setCategories(data.categories ?? []);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchProducts]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  async function handleDelete() {
    if (!deleteProduct) return;

    try {
      setDeleting(true);

      const response = await fetch(
        `/api/v1/products/${deleteProduct.id}`,
        { method: "DELETE" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to delete product."
        );
      }

      setDeleteProduct(null);
      setActiveMenu(null);

      await fetchProducts();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Failed to delete product."
      );
    } finally {
      setDeleting(false);
    }
  }

  function formatPrice(price: number | string) {
    return `LKR ${Number(price).toLocaleString("en-LK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">
            Products & Categories
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your product catalogue and categories.
          </p>
        </div>

        <Link
          href="/master-files/products/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white transition hover:bg-indigo-700"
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
          description="Active catalogue"
          icon={Package}
          color="indigo"
        />

        <SummaryCard
          title="Categories"
          value={summary.totalCategories}
          description="Across product groups"
          icon={Layers3}
          color="emerald"
        />

        <SummaryCard
          title="Low Stock"
          value={summary.lowStock}
          description="Needs attention"
          icon={AlertTriangle}
          color="rose"
        />

      </div>

      {/* SEARCH AND FILTER */}

      <div className="rounded-xl border border-slate-200 bg-white p-4">

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.5fr)_minmax(200px,0.8fr)]">

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search product name or SKU"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm text-slate-600 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All Categories</option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

        </div>
      </div>

      {/* PRODUCT TABLE */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

        <div className="overflow-x-auto">

          <table className="w-full min-w-[1050px] text-left">

            <thead>
              <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">

                <th className="px-5 py-4">Product / SKU</th>
                <th className="px-4 py-4">Category</th>
                <th className="px-4 py-4">Unit</th>
                <th className="px-4 py-4">Case</th>
                <th className="px-4 py-4 text-center">Unit per Case</th>
                <th className="px-4 py-4">Selling Price</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-4 py-4 text-center">Actions</th>

              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <Loader2 className="mx-auto animate-spin text-indigo-600" />
                    <p className="mt-2 text-sm text-slate-500">
                      Loading products...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-sm text-rose-600">
                    {error}
                    <button
                      onClick={fetchProducts}
                      className="ml-2 font-semibold underline"
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <Package
                      size={32}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      No products found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Add a product or change your search filters.
                    </p>
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr
                    key={product.id}
                    className="transition hover:bg-slate-50/70"
                  >

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {product.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {product.sku}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      {product.category?.name ?? "-"}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      {product.unit?.name ?? "-"}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      {product.case?.name ?? "-"}
                    </td>

                    <td className="px-4 py-4 text-center text-sm text-slate-600">
                      {product.unitsPerCase ?? "-"}
                    </td>

                    <td className="px-4 py-4 text-sm font-medium text-slate-700">
                      {formatPrice(product.sellingPrice)}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          product.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {product.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="relative px-4 py-4 text-center">

                      <button
                        onClick={() =>
                          setActiveMenu(
                            activeMenu === product.id
                              ? null
                              : product.id
                          )
                        }
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Product actions"
                      >
                        <MoreVertical size={18} />
                      </button>

                      {activeMenu === product.id && (
                        <div className="absolute right-10 top-12 z-20 w-40 rounded-lg border border-slate-200 bg-white p-1 text-left shadow-lg">

                          <Link
                            href={`/master-files/products/${product.id}/edit`}
                            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                            onClick={() => setActiveMenu(null)}
                          >
                            <Pencil size={15} />
                            Edit Product
                          </Link>

                          <button
                            onClick={() => {
                              setDeleteProduct(product);
                              setActiveMenu(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={15} />
                            Delete Product
                          </button>

                        </div>
                      )}

                    </td>

                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        {/* PAGINATION */}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">

          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">

            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={17} />
            </button>

          </div>
        </div>

      </div>

      {/* DELETE CONFIRMATION */}

      {deleteProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4">

          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">

            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                Delete Product
              </h2>

              <button
                onClick={() => setDeleteProduct(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Close dialog"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-sm leading-6 text-slate-500">
              Are you sure you want to deactivate{" "}
              <span className="font-semibold text-slate-800">
                {deleteProduct.name}
              </span>
              ? This product will no longer appear in the active catalogue.
            </p>

            <div className="mt-6 flex justify-end gap-3">

              <button
                onClick={() => setDeleteProduct(null)}
                disabled={deleting}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                Delete Product
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

/* SUMMARY CARD */

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  color: "indigo" | "emerald" | "rose";
}) {
  const styles = {
    indigo: {
      icon: "bg-indigo-50 text-indigo-600",
      description: "text-indigo-600",
    },
    emerald: {
      icon: "bg-emerald-50 text-emerald-600",
      description: "text-emerald-600",
    },
    rose: {
      icon: "bg-rose-50 text-rose-600",
      description: "text-rose-600",
    },
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">

      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-2 text-2xl font-bold text-slate-800">
            {value.toLocaleString()}
          </h3>
        </div>

        <div className={`rounded-lg p-2.5 ${styles[color].icon}`}>
          <Icon size={19} />
        </div>
      </div>

      <p className={`mt-3 text-xs font-medium ${styles[color].description}`}>
        {description}
      </p>

    </div>
  );
}