"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Loader2,
  Save,
  Package,
  AlertCircle,
  Search,
  Pencil,
  X,
  Check,
} from "lucide-react";

interface Supplier {
  id: string;
  supplierName: string;
  supplierCode: string | null;
}

interface Product {
  id: string;
  productName: string;
  sku: string;
  baseUnit: string;
  caseName: string | null;
  unitsPerCase: string;
  sellingPrice: string;
}

interface PurchaseLine {
  localId: string;
  productId: string;
  unitsPerCase: string;
  caseQuantity: string;
  additionalQuantity: string;
  unitCost: string;
  sellingPrice: string;
  discount: string;
}

interface PurchaseOptions {
  suppliers: Supplier[];
  products: Product[];
}

interface CalculatedLine extends PurchaseLine {
  product: Product | undefined;
  baseQuantity: number;
  lineTotal: number;
}

const emptyLine: PurchaseLine = {
  localId: "",
  productId: "",
  unitsPerCase: "1",
  caseQuantity: "0",
  additionalQuantity: "0",
  unitCost: "0",
  sellingPrice: "0",
  discount: "0",
};

function money(value: number) {
  return `LKR ${value.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function numeric(value: string) {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
}

export default function PurchaseForm() {
  const router = useRouter();
  const productSearchRef = useRef<HTMLDivElement>(null);

  const [purchaseId, setPurchaseId] = useState<string | null>(null);
  const [loadingPurchase, setLoadingPurchase] = useState(false);

  const [options, setOptions] = useState<PurchaseOptions>({
    suppliers: [],
    products: [],
  });

  const [supplierId, setSupplierId] = useState("");
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10),
  );

  const [discount, setDiscount] = useState("0");
  const [taxAmount, setTaxAmount] = useState("0");
  const [notes, setNotes] = useState("");

  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [formLine, setFormLine] = useState<PurchaseLine>({
    ...emptyLine,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [showProductOptions, setShowProductOptions] = useState(false);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOptions() {
      try {
        setLoadingOptions(true);

        const response = await fetch("/api/v1/purchases/options", {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load purchase options.",
          );
        }

        setOptions(result.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load purchase options.",
        );
      } finally {
        setLoadingOptions(false);
      }
    }

    fetchOptions();
  }, []);

  // LOAD EXISTING DRAFT PURCHASE
  useEffect(() => {
    async function loadPurchase() {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("id");

      if (!id) return;

      try {
        setLoadingPurchase(true);
        setError("");

        const response = await fetch(
          `/api/v1/purchases/${encodeURIComponent(id)}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load purchase.",
          );
        }

        const purchase = result.data;

        if (!purchase) {
          throw new Error("Purchase not found.");
        }

        if (purchase.status !== "DRAFT") {
          router.replace("/purchases");
          return;
        }

        setPurchaseId(purchase.id);
        setSupplierId(purchase.supplierId ?? "");
        setSupplierInvoiceNo(purchase.supplierInvoiceNo ?? "");

        setPurchaseDate(
          purchase.purchaseDate
            ? String(purchase.purchaseDate).slice(0, 10)
            : new Date().toISOString().slice(0, 10),
        );

        setDiscount(String(purchase.discount ?? 0));
        setTaxAmount(String(purchase.taxAmount ?? 0));
        setNotes(purchase.notes ?? "");

        const purchaseLines: PurchaseLine[] = (
          purchase.items ?? []
        ).map(
          (item: {
            id: string;
            productId: string;
            unitsPerCase: number | string;
            caseQuantity: number | string;
            additionalQuantity: number | string;
            unitCost: number | string;
            sellingPrice: number | string;
            discount: number | string;
          }) => ({
            localId: item.id,
            productId: item.productId,
            unitsPerCase: String(item.unitsPerCase ?? 1),
            caseQuantity: String(item.caseQuantity ?? 0),
            additionalQuantity: String(item.additionalQuantity ?? 0),
            unitCost: String(item.unitCost ?? 0),
            sellingPrice: String(item.sellingPrice ?? 0),
            discount: String(item.discount ?? 0),
          }),
        );

        setLines(purchaseLines);
        resetItemForm();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load purchase.",
        );
      } finally {
        setLoadingPurchase(false);
      }
    }

    if (!loadingOptions) {
      loadPurchase();
    }
  }, [loadingOptions, router]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        productSearchRef.current &&
        !productSearchRef.current.contains(event.target as Node)
      ) {
        setShowProductOptions(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const calculatedLines: CalculatedLine[] = useMemo(() => {
    return lines.map((line) => {
      const product = options.products.find(
        (item) => item.id === line.productId,
      );

      const cases = numeric(line.caseQuantity);
      const loose = numeric(line.additionalQuantity);
      const unitsPerCase = numeric(line.unitsPerCase);
      const cost = numeric(line.unitCost);
      const lineDiscount = numeric(line.discount);

      const baseQuantity = cases * unitsPerCase + loose;

      const lineTotal = Math.max(
        0,
        baseQuantity * cost - lineDiscount,
      );

      return {
        ...line,
        product,
        baseQuantity,
        lineTotal,
      };
    });
  }, [lines, options.products]);

  const subtotal = calculatedLines.reduce(
    (total, line) => total + line.lineTotal,
    0,
  );

  const totalAmount =
    subtotal - numeric(discount) + numeric(taxAmount);

  const totalUnits = calculatedLines.reduce(
    (total, line) => total + line.baseQuantity,
    0,
  );

  const totalCases = calculatedLines.reduce(
    (total, line) => total + numeric(line.caseQuantity),
    0,
  );

  const selectedProduct = options.products.find(
    (product) => product.id === formLine.productId,
  );

  const filteredProducts = options.products.filter((product) => {
    const search = productSearch.trim().toLowerCase();

    if (!search) return true;

    return (
      product.productName.toLowerCase().includes(search) ||
      product.sku.toLowerCase().includes(search)
    );
  });

  function resetItemForm() {
    setFormLine({ ...emptyLine });
    setEditingId(null);
    setProductSearch("");
    setShowProductOptions(false);
  }

  function selectProduct(product: Product) {
    setFormLine((previous) => ({
      ...previous,
      productId: product.id,
      unitsPerCase: product.unitsPerCase || "1",
      sellingPrice: product.sellingPrice || "0",
    }));

    setProductSearch(`${product.productName} / ${product.sku}`);
    setShowProductOptions(false);
    setError("");
  }

  function updateFormLine(
    field: keyof PurchaseLine,
    value: string,
  ) {
    setFormLine((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function startNewItem() {
    resetItemForm();
    setError("");
  }

  function editLine(line: PurchaseLine) {
    const product = options.products.find(
      (item) => item.id === line.productId,
    );

    setFormLine({ ...line });
    setEditingId(line.localId);

    setProductSearch(
      product
        ? `${product.productName} / ${product.sku}`
        : "",
    );

    setShowProductOptions(false);
    setError("");
  }

  function saveItem() {
    if (!formLine.productId) {
      setError("Please select a product.");
      return;
    }

    if (numeric(formLine.unitsPerCase) <= 0) {
      setError("Units per case must be greater than zero.");
      return;
    }

    if (
      numeric(formLine.caseQuantity) < 0 ||
      numeric(formLine.additionalQuantity) < 0 ||
      numeric(formLine.unitCost) < 0 ||
      numeric(formLine.sellingPrice) < 0 ||
      numeric(formLine.discount) < 0
    ) {
      setError("Purchase values cannot be negative.");
      return;
    }

    const baseQuantity =
      numeric(formLine.caseQuantity) *
        numeric(formLine.unitsPerCase) +
      numeric(formLine.additionalQuantity);

    if (baseQuantity <= 0) {
      setError("Purchase quantity must be greater than zero.");
      return;
    }

    if (
      baseQuantity * numeric(formLine.unitCost) -
        numeric(formLine.discount) <
      0
    ) {
      setError("Line discount cannot exceed the line value.");
      return;
    }

    if (editingId) {
      setLines((previous) =>
        previous.map((line) =>
          line.localId === editingId
            ? { ...formLine, localId: editingId }
            : line,
        ),
      );
    } else {
      setLines((previous) => [
        ...previous,
        {
          ...formLine,
          localId: crypto.randomUUID(),
        },
      ]);
    }

    resetItemForm();
    setError("");
  }

  function removeLine(localId: string) {
    setLines((previous) =>
      previous.filter((line) => line.localId !== localId),
    );

    if (editingId === localId) {
      resetItemForm();
    }
  }

  function validate() {
    if (!supplierId) {
      setError("Please select a supplier.");
      return false;
    }

    if (!purchaseDate) {
      setError("Please select purchase date.");
      return false;
    }

    if (lines.length === 0) {
      setError("Please add at least one purchase item.");
      return false;
    }

    for (const line of calculatedLines) {
      if (!line.productId) {
        setError("Please select a product for every purchase line.");
        return false;
      }

      if (numeric(line.unitsPerCase) <= 0) {
        setError("Units per case must be greater than zero.");
        return false;
      }

      if (
        numeric(line.caseQuantity) < 0 ||
        numeric(line.additionalQuantity) < 0 ||
        numeric(line.unitCost) < 0 ||
        numeric(line.sellingPrice) < 0 ||
        numeric(line.discount) < 0
      ) {
        setError("Purchase values cannot be negative.");
        return false;
      }

      if (line.baseQuantity <= 0) {
        setError(
          "Each purchase line must have a quantity greater than zero.",
        );
        return false;
      }

      if (
        line.baseQuantity * numeric(line.unitCost) -
          numeric(line.discount) <
        0
      ) {
        setError("Line discount cannot exceed the line value.");
        return false;
      }
    }

    if (numeric(discount) < 0 || numeric(taxAmount) < 0) {
      setError("Discount and tax cannot be negative.");
      return false;
    }

    if (totalAmount < 0) {
      setError("Purchase total cannot be negative.");
      return false;
    }

    setError("");
    return true;
  }

  async function savePurchase(postImmediately: boolean) {
    if (!validate()) return;

    try {
      setSaving(true);
      setError("");

      const payload = {
        supplierId,
        supplierInvoiceNo: supplierInvoiceNo.trim() || null,
        purchaseDate,
        discount: numeric(discount),
        taxAmount: numeric(taxAmount),
        notes: notes.trim() || null,
        items: calculatedLines.map((line) => ({
          productId: line.productId,
          unitsPerCase: numeric(line.unitsPerCase),
          caseQuantity: numeric(line.caseQuantity),
          additionalQuantity: numeric(line.additionalQuantity),
          unitCost: numeric(line.unitCost),
          sellingPrice: numeric(line.sellingPrice),
          discount: numeric(line.discount),
        })),
      };

      const isUpdate = Boolean(purchaseId);

      const response = await fetch(
        isUpdate
          ? `/api/v1/purchases/${purchaseId}`
          : "/api/v1/purchases",
        {
          method: isUpdate ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save purchase.",
        );
      }

      const savedPurchaseId = purchaseId ?? result.data.id;

      if (!savedPurchaseId) {
        throw new Error("Purchase ID was not returned.");
      }

      setPurchaseId(savedPurchaseId);

      if (postImmediately) {
        const postResponse = await fetch(
          `/api/v1/purchases/${savedPurchaseId}/post`,
          {
            method: "POST",
          },
        );

        const postResult = await postResponse.json();

        if (!postResponse.ok || !postResult.success) {
          throw new Error(
            postResult.message ||
              "Purchase saved, but posting failed.",
          );
        }
      }

      router.push("/purchases");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving purchase.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loadingOptions || loadingPurchase) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <div className="text-center">
          <Loader2
            className="mx-auto animate-spin text-indigo-600"
            size={30}
          />
          <p className="mt-3 text-sm text-gray-500">
            {loadingPurchase
              ? "Loading purchase details..."
              : "Loading purchase options..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={() => router.push("/purchases")}
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft size={16} />
            Back to Purchases
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            {purchaseId ? "Edit Purchase Draft" : "New Purchase"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            {purchaseId
              ? "Update the existing draft purchase details."
              : "Add supplier invoice items and record packaging quantities."}
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0 text-red-600"
          />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* PURCHASE INFORMATION */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-2">
          <Package size={18} className="text-indigo-600" />
          <h2 className="text-sm font-semibold text-gray-900">
            Purchase Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Field label="Supplier" required>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className={inputClass}
            >
              <option value="">Select supplier</option>

              {options.suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.supplierName}
                  {supplier.supplierCode
                    ? ` (${supplier.supplierCode})`
                    : ""}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Supplier invoice number">
            <input
              value={supplierInvoiceNo}
              onChange={(e) => setSupplierInvoiceNo(e.target.value)}
              placeholder="Enter invoice number"
              className={inputClass}
            />
          </Field>

          <Field label="Purchase date" required>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </section>

      {/* PURCHASE ITEMS TABLE */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Purchase Items
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {lines.length} item(s) added. Select a row to edit.
            </p>
          </div>

          <button
            type="button"
            onClick={startNewItem}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={15} />
            New Item
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">
            <Package
              size={30}
              className="mx-auto text-gray-300"
            />

            <p className="mt-3 text-sm font-medium text-gray-700">
              No purchase items added
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Use the form below to add your first product.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <div className="max-h-[430px] overflow-auto">
              <table className="w-full min-w-[1050px] text-left text-xs">
                <thead className="sticky top-0 z-10 bg-gray-50">
                  <tr className="border-b border-gray-200 text-[10px] uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-3 py-3 text-right">
                      Unit / Case
                    </th>
                    <th className="px-3 py-3 text-right">
                      Cases
                    </th>
                    <th className="px-3 py-3 text-right">
                      Loose Units
                    </th>
                    <th className="px-3 py-3 text-right">
                      Cost / Unit
                    </th>
                    <th className="px-3 py-3 text-right">
                      Selling Price
                    </th>
                    <th className="px-3 py-3 text-right">
                      Base Quantity
                    </th>
                    <th className="px-3 py-3 text-right">
                      Total Value
                    </th>
                    <th className="px-3 py-3 text-center">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {calculatedLines.map((line) => {
                    const isEditing = editingId === line.localId;

                    return (
                      <tr
                        key={line.localId}
                        onClick={() => editLine(line)}
                        className={`cursor-pointer transition ${
                          isEditing
                            ? "bg-indigo-50"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-800">
                            {line.product?.productName ||
                              "Unknown product"}
                          </div>
                          <div className="mt-1 text-[10px] text-gray-400">
                            {line.product?.sku || "-"}
                          </div>
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {line.unitsPerCase}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {line.caseQuantity}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {line.additionalQuantity}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {numeric(line.unitCost).toLocaleString(
                            "en-LK",
                          )}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {numeric(line.sellingPrice).toLocaleString(
                            "en-LK",
                          )}
                        </td>

                        <td className="px-3 py-3 text-right font-medium text-gray-800">
                          {line.baseQuantity.toLocaleString()}{" "}
                          {line.product?.baseUnit || "Units"}
                        </td>

                        <td className="px-3 py-3 text-right font-semibold text-gray-900">
                          {money(line.lineTotal)}
                        </td>

                        <td
                          className="px-3 py-3 text-center"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => editLine(line)}
                              className="rounded-md p-2 text-indigo-600 hover:bg-indigo-50"
                              title="Edit item"
                            >
                              <Pencil size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                removeLine(line.localId)
                              }
                              className="rounded-md p-2 text-red-500 hover:bg-red-50"
                              title="Remove item"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-2 border-t border-gray-200 bg-indigo-50 px-4 py-3 sm:flex-row sm:items-center">
              <div className="text-xs text-gray-600">
                Total cases:{" "}
                <strong>{totalCases.toLocaleString()}</strong>
                <span className="mx-2">|</span>
                Total units:{" "}
                <strong>{totalUnits.toLocaleString()}</strong>
              </div>

              <div className="text-right">
                <span className="text-xs font-medium text-gray-600">
                  Total Value
                </span>

                <p className="text-lg font-bold text-indigo-600">
                  {money(subtotal)}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ADD / EDIT ITEM FORM */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              {editingId ? (
                <Pencil size={17} className="text-indigo-600" />
              ) : (
                <Plus size={18} className="text-indigo-600" />
              )}

              <h2 className="text-sm font-semibold text-gray-900">
                {editingId
                  ? "Edit Purchase Item"
                  : "New Purchase Item"}
              </h2>
            </div>

            <p className="mt-1 text-xs text-gray-500">
              {editingId
                ? "Update the selected purchase line."
                : "Select a product and enter its purchase quantities."}
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetItemForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-800"
            >
              <X size={14} />
              Cancel editing
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* SEARCHABLE PRODUCT DROPDOWN */}

          <div
            className="relative xl:col-span-2"
            ref={productSearchRef}
          >
            <Field label="Product" required>
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  value={productSearch}
                  onFocus={() => setShowProductOptions(true)}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setShowProductOptions(true);

                    if (
                      formLine.productId &&
                      !options.products.some(
                        (product) =>
                          product.id === formLine.productId &&
                          `${product.productName} / ${product.sku}` ===
                            e.target.value,
                      )
                    ) {
                      setFormLine((previous) => ({
                        ...previous,
                        productId: "",
                      }));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setShowProductOptions(false);
                    }

                    if (
                      e.key === "Enter" &&
                      showProductOptions &&
                      filteredProducts.length === 1
                    ) {
                      e.preventDefault();
                      selectProduct(filteredProducts[0]);
                    }
                  }}
                  placeholder="Search product name or SKU..."
                  className={`${inputClass} pl-9`}
                />

                {showProductOptions && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-xl">
                    {filteredProducts.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-gray-500">
                        No matching products found.
                      </div>
                    ) : (
                      filteredProducts.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          onMouseDown={(event) =>
                            event.preventDefault()
                          }
                          onClick={() => selectProduct(product)}
                          className={`flex w-full items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 text-left last:border-0 hover:bg-indigo-50 ${
                            formLine.productId === product.id
                              ? "bg-indigo-50"
                              : ""
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-800">
                              {product.productName}
                            </p>

                            <p className="mt-1 text-[11px] text-gray-400">
                              SKU: {product.sku}
                            </p>
                          </div>

                          {formLine.productId === product.id && (
                            <Check
                              size={16}
                              className="shrink-0 text-indigo-600"
                            />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </Field>
          </div>

          <Field label="Unit per case">
            <input
              type="number"
              min="0.0001"
              step="any"
              value={formLine.unitsPerCase}
              onChange={(e) =>
                updateFormLine("unitsPerCase", e.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field
            label={`Cases${
              selectedProduct?.caseName
                ? ` (${selectedProduct.caseName})`
                : ""
            }`}
          >
            <input
              type="number"
              min="0"
              step="any"
              value={formLine.caseQuantity}
              onChange={(e) =>
                updateFormLine("caseQuantity", e.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field
            label={`Loose units (${selectedProduct?.baseUnit || "Unit"})`}
          >
            <input
              type="number"
              min="0"
              step="any"
              value={formLine.additionalQuantity}
              onChange={(e) =>
                updateFormLine(
                  "additionalQuantity",
                  e.target.value,
                )
              }
              className={inputClass}
            />
          </Field>

          <Field label="Cost price per base unit (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={formLine.unitCost}
              onChange={(e) =>
                updateFormLine("unitCost", e.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field label="Selling price (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={formLine.sellingPrice}
              onChange={(e) =>
                updateFormLine("sellingPrice", e.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field label="Line discount (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={formLine.discount}
              onChange={(e) =>
                updateFormLine("discount", e.target.value)
              }
              className={inputClass}
            />
          </Field>
        </div>

        {/* LIVE ITEM CALCULATION */}

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Metric
            label="Base Quantity"
            value={`${(
              numeric(formLine.caseQuantity) *
                numeric(formLine.unitsPerCase) +
              numeric(formLine.additionalQuantity)
            ).toLocaleString()} ${selectedProduct?.baseUnit || "Units"}`}
          />

          <Metric
            label="Line Value"
            value={money(
              Math.max(
                0,
                (
                  numeric(formLine.caseQuantity) *
                    numeric(formLine.unitsPerCase) +
                  numeric(formLine.additionalQuantity)
                ) *
                  numeric(formLine.unitCost) -
                  numeric(formLine.discount),
              ),
            )}
          />

          <Metric
            label="Selling Value"
            value={money(
              (
                numeric(formLine.caseQuantity) *
                  numeric(formLine.unitsPerCase) +
                numeric(formLine.additionalQuantity)
              ) * numeric(formLine.sellingPrice),
            )}
          />
        </div>

        {selectedProduct && (
          <p className="mt-3 text-xs text-gray-500">
            {formLine.caseQuantity || 0}{" "}
            {selectedProduct.caseName || "Cases"} ×{" "}
            {formLine.unitsPerCase || 0}{" "}
            {selectedProduct.baseUnit} +{" "}
            {formLine.additionalQuantity || 0} loose units
          </p>
        )}

        <div className="mt-5 flex flex-col justify-end gap-2 border-t border-gray-100 pt-4 sm:flex-row">
          {editingId && (
            <button
              type="button"
              onClick={resetItemForm}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-200 px-5 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              <X size={15} />
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={saveItem}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            {editingId ? (
              <>
                <Check size={15} />
                Update Purchase Item
              </>
            ) : (
              <>
                <Plus size={15} />
                Add Purchase Item
              </>
            )}
          </button>
        </div>
      </section>

      {/* PURCHASE SUMMARY */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-5 text-sm font-semibold text-gray-900">
          Purchase Summary
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Total cases"
            value={totalCases.toLocaleString()}
          />

          <Metric
            label="Total base units"
            value={totalUnits.toLocaleString()}
          />

          <Metric
            label="Subtotal"
            value={money(subtotal)}
          />

          <Metric
            label="Total amount"
            value={money(totalAmount)}
            highlight
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Purchase discount (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Tax amount (LKR)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={taxAmount}
              onChange={(e) => setTaxAmount(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Notes">
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional purchase notes..."
              className={`${inputClass} h-auto py-3`}
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-5 sm:flex-row">
          <button
            type="button"
            disabled={saving}
            onClick={() => router.push("/purchases")}
            className="h-10 rounded-lg border border-gray-200 px-5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => savePurchase(false)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-white px-5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Save as Draft
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => savePurchase(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Package size={16} />
            )}
            Save & Post
          </button>
        </div>
      </section>
    </div>
  );
}

const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-gray-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function Metric({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-lg p-4 ${
        highlight
          ? "bg-indigo-50"
          : "border border-gray-200 bg-white"
      }`}
    >
      <p className="text-xs text-gray-500">{label}</p>

      <p
        className={`mt-2 text-base font-bold ${
          highlight ? "text-indigo-600" : "text-gray-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}