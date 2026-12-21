"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Box,
  Loader2,
  Package,
  Save,
  Info,
  AlertCircle,
} from "lucide-react";

interface Category {
  id: string;
  categoryName: string;
}

interface Unit {
  id: string;
  unitName: string;
  unitCode: string;
}

interface ProductCase {
  id: string;
  caseName: string;
  caseCode: string;
}

interface ProductOptionsResponse {
  success: boolean;
  message: string;
  data: {
    categories: Category[];
    units: Unit[];
    cases: ProductCase[];
  };
}

interface ProductFormData {
  productName: string;
  sku: string;
  categoryId: string;
  baseUnitId: string;
  caseId: string;
  unitsPerCase: string;
  sellingPrice: string;
  minimumStock: string;
}

const initialForm: ProductFormData = {
  productName: "",
  sku: "",
  categoryId: "",
  baseUnitId: "",
  caseId: "",
  unitsPerCase: "0",
  sellingPrice: "0",
  minimumStock: "0",
};

export default function AddProductPage() {
  const router = useRouter();

  const [form, setForm] = useState<ProductFormData>(initialForm);

  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [cases, setCases] = useState<ProductCase[]>([]);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState("");

  // ==========================================
  // FETCH DROPDOWN OPTIONS
  // ==========================================

  useEffect(() => {
    async function fetchOptions() {
      try {
        setLoadingOptions(true);

        const response = await fetch(
          "/api/v1/products/options",
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const result: ProductOptionsResponse =
          await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load product options.",
          );
        }

        setCategories(result.data.categories);
        setUnits(result.data.units);
        setCases(result.data.cases);
      } catch (error) {
        setApiError(
          error instanceof Error
            ? error.message
            : "Unable to load product options.",
        );
      } finally {
        setLoadingOptions(false);
      }
    }

    fetchOptions();
  }, []);

  // ==========================================
  // HANDLE INPUT
  // ==========================================

  function handleChange(
    field: keyof ProductFormData,
    value: string,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));

    setApiError("");
  }

  // ==========================================
  // CLIENT VALIDATION
  // ==========================================

  function validateForm() {
    const newErrors: Record<string, string> = {};

    if (!form.productName.trim()) {
      newErrors.productName = "Product name is required.";
    }

    if (!form.sku.trim()) {
      newErrors.sku = "SKU is required.";
    }

    if (!form.baseUnitId) {
      newErrors.baseUnitId = "Please select a base unit.";
    }

    const unitsPerCase = Number(form.unitsPerCase);
    const sellingPrice = Number(form.sellingPrice);
    const minimumStock = Number(form.minimumStock);

    if (
      !Number.isFinite(unitsPerCase) ||
      unitsPerCase < 0
    ) {
      newErrors.unitsPerCase =
        "Enter a valid non-negative quantity.";
    }

    if (
      !Number.isFinite(sellingPrice) ||
      sellingPrice < 0
    ) {
      newErrors.sellingPrice =
        "Enter a valid selling price.";
    }

    if (
      !Number.isFinite(minimumStock) ||
      minimumStock < 0
    ) {
      newErrors.minimumStock =
        "Enter a valid minimum stock.";
    }

    if (
      form.caseId &&
      (!Number.isFinite(unitsPerCase) || unitsPerCase <= 0)
    ) {
      newErrors.unitsPerCase =
        "Units per case must be greater than zero.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  // ==========================================
  // SAVE PRODUCT
  // ==========================================

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSaving(true);
    setApiError("");

    try {
      const payload = {
        productName: form.productName.trim(),
        sku: form.sku.trim().toUpperCase(),

        categoryId: form.categoryId || null,
        baseUnitId: form.baseUnitId,
        caseId: form.caseId || null,

        unitsPerCase: Number(form.unitsPerCase),
        sellingPrice: Number(form.sellingPrice),
        minimumStock: Number(form.minimumStock),
      };

      const response = await fetch(
        "/api/v1/products",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save product.",
        );
      }

      router.push("/master-files/products");
      router.refresh();
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the product.",
      );
    } finally {
      setSaving(false);
    }
  }

  const selectedBaseUnit = units.find(
    (unit) => unit.id === form.baseUnitId,
  );

  const selectedCase = cases.find(
    (item) => item.id === form.caseId,
  );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <button
            type="button"
            onClick={() => router.push("/master-files/products")}
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-indigo-600"
          >
            <ArrowLeft size={16} />
            Back to Products
          </button>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Product Setup & Packaging Units
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Set the base stock unit and name the packaging used on purchases.
          </p>
        </div>

        <button
          type="submit"
          form="add-product-form"
          disabled={saving || loadingOptions}
          className="hidden md:inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}

          {saving ? "Saving..." : "Save Product"}
        </button>

      </div>

      {/* API ERROR */}

      {apiError && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">

          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-red-600"
          />

          <p className="text-sm text-red-700">
            {apiError}
          </p>

        </div>
      )}

      {loadingOptions ? (
        <div className="flex min-h-[300px] items-center justify-center rounded-xl border border-gray-200 bg-white">

          <div className="text-center">
            <Loader2
              size={28}
              className="mx-auto animate-spin text-indigo-600"
            />

            <p className="mt-3 text-sm text-gray-500">
              Loading product options...
            </p>
          </div>

        </div>
      ) : (
        <form
          id="add-product-form"
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]"
        >

          {/* LEFT CONTENT */}

          <div className="space-y-5">

            {/* PRODUCT DETAILS */}

            <section className="rounded-xl border border-gray-200 bg-white p-5">

              <div className="mb-5">
                <div className="flex items-center gap-2">
                  <Package
                    size={19}
                    className="text-indigo-600"
                  />

                  <h2 className="text-sm font-semibold text-gray-900">
                    Product Details
                  </h2>
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Enter the product information and the unit used to track stock.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                {/* PRODUCT NAME */}

                <FormField
                  label="Product name"
                  error={errors.productName}
                >
                  <input
                    type="text"
                    value={form.productName}
                    onChange={(event) =>
                      handleChange(
                        "productName",
                        event.target.value,
                      )
                    }
                    placeholder="Enter product name"
                    maxLength={150}
                    className={inputClass(errors.productName)}
                  />
                </FormField>

                {/* SKU */}

                <FormField
                  label="SKU"
                  error={errors.sku}
                >
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(event) =>
                      handleChange(
                        "sku",
                        event.target.value.toUpperCase(),
                      )
                    }
                    placeholder="Example: BIS-001"
                    maxLength={50}
                    className={inputClass(errors.sku)}
                  />
                </FormField>

                {/* CATEGORY */}

                <FormField
                  label="Category"
                  error={errors.categoryId}
                >
                  <select
                    value={form.categoryId}
                    onChange={(event) =>
                      handleChange(
                        "categoryId",
                        event.target.value,
                      )
                    }
                    className={inputClass(errors.categoryId)}
                  >
                    <option value="">
                      Select category
                    </option>

                    {categories.map((category) => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.categoryName}
                      </option>
                    ))}
                  </select>
                </FormField>

                {/* BASE UNIT */}

                <FormField
                  label="Base unit"
                  error={errors.baseUnitId}
                >
                  <select
                    value={form.baseUnitId}
                    onChange={(event) =>
                      handleChange(
                        "baseUnitId",
                        event.target.value,
                      )
                    }
                    className={inputClass(errors.baseUnitId)}
                  >
                    <option value="">
                      Select base unit
                    </option>

                    {units.map((unit) => (
                      <option
                        key={unit.id}
                        value={unit.id}
                      >
                        {unit.unitName}
                      </option>
                    ))}
                  </select>
                </FormField>

                {/* CASE */}

                <FormField
                  label="Cases"
                  error={errors.caseId}
                >
                  <select
                    value={form.caseId}
                    onChange={(event) =>
                      handleChange(
                        "caseId",
                        event.target.value,
                      )
                    }
                    className={inputClass(errors.caseId)}
                  >
                    <option value="">
                      No packaging case
                    </option>

                    {cases.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.caseName}
                      </option>
                    ))}
                  </select>
                </FormField>

                {/* UNITS PER CASE */}

                <FormField
                  label="Units per case"
                  error={errors.unitsPerCase}
                >
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.unitsPerCase}
                    disabled={!form.caseId}
                    onChange={(event) =>
                      handleChange(
                        "unitsPerCase",
                        event.target.value,
                      )
                    }
                    placeholder="Enter units per case"
                    className={`${inputClass(errors.unitsPerCase)} disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400`}
                  />
                </FormField>

                {/* SELLING PRICE */}

                <FormField
                  label="Selling price (LKR)"
                  error={errors.sellingPrice}
                >
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.sellingPrice}
                    onChange={(event) =>
                      handleChange(
                        "sellingPrice",
                        event.target.value,
                      )
                    }
                    placeholder="0.00"
                    className={inputClass(errors.sellingPrice)}
                  />
                </FormField>

                {/* MINIMUM STOCK */}

                <FormField
                  label="Minimum stock"
                  error={errors.minimumStock}
                >
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.minimumStock}
                    onChange={(event) =>
                      handleChange(
                        "minimumStock",
                        event.target.value,
                      )
                    }
                    placeholder="0"
                    className={inputClass(errors.minimumStock)}
                  />
                </FormField>

              </div>

            </section>

            <button
                type="submit"
                form="add-product-form"
                disabled={saving || loadingOptions}
                className="md:hidden inline-flex w-full h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                ) : (
                    <Save size={16} />
                )}

                {saving ? "Saving..." : "Save Product"}
            </button>

            {/* PACKAGING UNITS */}

            <section className="rounded-xl border border-gray-200 bg-white p-5">

              <div className="mb-5">
                <h2 className="text-sm font-semibold text-gray-900">
                  Packaging Units
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Review the selected units for this product.
                </p>
              </div>

              <div className="overflow-x-auto">

                <table className="w-full min-w-[450px] text-left">

                  <thead>
                    <tr className="bg-gray-50">
                      <th className="rounded-l-lg px-3 py-3 text-[10px] font-semibold text-gray-500">
                        PACKAGING NAME
                      </th>

                      <th className="px-3 py-3 text-[10px] font-semibold text-gray-500">
                        ROLE
                      </th>

                      <th className="rounded-r-lg px-3 py-3 text-[10px] font-semibold text-gray-500">
                        CONVERSION
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">

                    <tr>
                      <td className="px-3 py-4 text-sm font-medium text-gray-800">
                        {selectedCase?.caseName || "Not selected"}
                      </td>

                      <td className="px-3 py-4 text-xs text-gray-500">
                        Purchase packaging
                      </td>

                      <td className="px-3 py-4 text-xs font-medium text-gray-700">
                        {selectedCase
                          ? `${form.unitsPerCase || "0"} ${selectedBaseUnit?.unitName || "units"}`
                          : "Not configured"}
                      </td>
                    </tr>

                    <tr>
                      <td className="px-3 py-4 text-sm font-medium text-gray-800">
                        {selectedBaseUnit?.unitName || "Not selected"}
                      </td>

                      <td className="px-3 py-4 text-xs text-gray-500">
                        Base stock unit
                      </td>

                      <td className="px-3 py-4 text-xs font-medium text-gray-700">
                        No conversion needed
                      </td>
                    </tr>

                  </tbody>

                </table>

              </div>

            </section>

          </div>

          {/* RIGHT CONTENT */}

          <div className="space-y-5">

            {/* CONVERSION POLICY */}

            <section className="rounded-xl border border-gray-200 bg-white p-5">

              <h2 className="text-sm font-semibold text-gray-900">
                Conversion Policy
              </h2>

              <div className="mt-4 rounded-lg bg-indigo-50 p-4">

                <div className="flex items-center gap-2">
                  <Info
                    size={16}
                    className="text-indigo-600"
                  />

                  <p className="text-xs font-semibold text-indigo-700">
                    Per-purchase conversion
                  </p>
                </div>

                <p className="mt-2 text-xs leading-5 text-gray-700">
                  Conversion quantity is recorded on each purchase;
                  no fixed global conversion is required.
                </p>

              </div>

              <p className="mt-4 text-xs leading-5 text-gray-500">
                A box can contain a different number of packets
                in another purchase batch. Inventory is always
                tracked in the selected base unit.
              </p>

            </section>

            {/* PRODUCT INFORMATION */}

            <section className="rounded-xl border border-gray-200 bg-white p-5">

              <h2 className="text-sm font-semibold text-gray-900">
                Product Information
              </h2>

              <div className="mt-4 space-y-4">

                <InfoRow
                  label="Product name"
                  value={form.productName || "-"}
                />

                <InfoRow
                  label="SKU"
                  value={form.sku.toUpperCase() || "-"}
                />

                <InfoRow
                  label="Category"
                  value={
                    categories.find(
                      (item) => item.id === form.categoryId,
                    )?.categoryName || "-"
                  }
                />

                <InfoRow
                  label="Base unit"
                  value={selectedBaseUnit?.unitName || "-"}
                />

              </div>

            </section>

          </div>

        </form>
      )}

    </div>
  );
}

// ==========================================
// REUSABLE FORM FIELD
// ==========================================

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">

      <label className="block text-xs font-semibold text-gray-700">
        {label}
      </label>

      {children}

      {error && (
        <p className="text-xs text-red-600">
          {error}
        </p>
      )}

    </div>
  );
}

// ==========================================
// INPUT CLASS
// ==========================================

function inputClass(error?: string) {
  return `
    h-10 w-full rounded-lg border px-3
    text-sm text-gray-700 outline-none
    transition
    placeholder:text-gray-400
    ${
      error
        ? "border-red-300 bg-red-50 focus:border-red-500"
        : "border-gray-200 bg-gray-50 focus:border-indigo-400 focus:bg-white"
    }
  `;
}

// ==========================================
// INFORMATION ROW
// ==========================================

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">

      <span className="text-xs text-gray-500">
        {label}
      </span>

      <span className="max-w-[60%] truncate text-right text-xs font-medium text-gray-800">
        {value}
      </span>

    </div>
  );
}