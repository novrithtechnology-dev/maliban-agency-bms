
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
  X,
} from "lucide-react";
import { toast } from "sonner";

interface SalesRep {
  id: string;
  repName: string;
}

interface Product {
  id: string;
  productName: string;
  sku: string;
  baseUnit: string;
  caseName: string | null;
  unitsPerCase: string;
  sellingPrice: string;
  availableStock: string;
}

interface LoadingSummaryOptions {
  salesReps: SalesRep[];
  products: Product[];
}

interface LoadingSummaryLine {
  localId: string;
  productId: string;
  unitRate: string;
  caseQuantity: string;
  unitQuantity: string;
  freeQuantity: string;
  returnQuantity: string;
  returnFreeQuantity: string;
}

interface CalculatedLine extends LoadingSummaryLine {
  product: Product | undefined;
  invoiceQuantity: number;
  totalQuantity: number;
  netStockDeduction: number;
  netSalesQuantity: number;
  lineAmount: number;
  availableStock: number;
}

interface LoadingSummaryItemResponse {
  id: string;
  productId: string;
  unitRate: number | string;
  caseQuantity: number | string;
  unitQuantity: number | string;
  freeQuantity: number | string;
  returnQuantity: number | string;
  returnFreeQuantity: number | string;
  product?: {
    id: string;
    productName: string;
    sku: string;
    baseUnit: string;
    caseName: string | null;
  } | null;
}

interface LoadingSummaryResponse {
  id: string;
  summaryNumber: string;
  salesRepId: string;
  invoiceNumbers: string | null;
  invoiceDate: string;
  remarks: string | null;
  status: string;
  items: LoadingSummaryItemResponse[];
}

const emptyLine: LoadingSummaryLine = {
  localId: "",
  productId: "",
  unitRate: "0",
  caseQuantity: "0",
  unitQuantity: "0",
  freeQuantity: "0",
  returnQuantity: "0",
  returnFreeQuantity: "0",
};

function numeric(value: string | number | null | undefined) {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
}

function money(value: number) {
  return `LKR ${value.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function localDate(value?: string) {
  if (!value) {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000)
      .toISOString()
      .slice(0, 10);
  }

  return String(value).slice(0, 10);
}

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-100";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-gray-600";

export default function LoadingSummaryForm() {
  const router = useRouter();
  const productSearchRef = useRef<HTMLDivElement>(null);

  const [summaryId, setSummaryId] = useState<string | null>(null);
  const [summaryNumber, setSummaryNumber] = useState("");

  const [options, setOptions] = useState<LoadingSummaryOptions>({
    salesReps: [],
    products: [],
  });

  const [salesRepId, setSalesRepId] = useState("");
  const [invoiceNumbers, setInvoiceNumbers] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(localDate());
  const [remarks, setRemarks] = useState("");

  const [lines, setLines] = useState<LoadingSummaryLine[]>([]);
  const [formLine, setFormLine] =
    useState<LoadingSummaryLine>({ ...emptyLine });

  const [productSearch, setProductSearch] = useState("");
  const [showProductOptions, setShowProductOptions] = useState(false);

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [posting, setPosting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isReadOnly, setIsReadOnly] = useState(false);

  // ---------------------------------------------
  // LOAD SALES REPS AND PRODUCTS
  // ---------------------------------------------

  useEffect(() => {
    async function fetchOptions() {
      try {
        setLoadingOptions(true);

        const response = await fetch(
          "/api/v1/loading-summaries/options",
          { cache: "no-store" },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load Loading Summary options.",
          );
        }

        setOptions(result.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load options.",
        );
      } finally {
        setLoadingOptions(false);
      }
    }

    fetchOptions();
  }, []);

  // ---------------------------------------------
  // LOAD EXISTING DRAFT
  // ---------------------------------------------

  useEffect(() => {
    async function loadSummary() {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("id");

      if (!id) return;

      try {
        setLoadingSummary(true);
        setError("");

        const response = await fetch(
          `/api/v1/loading-summaries/${encodeURIComponent(id)}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load Loading Summary.",
          );
        }

        const summary: LoadingSummaryResponse = result.data;

        if (!summary) {
          throw new Error("Loading Summary not found.");
        }

        if (summary.status !== "DRAFT") {
          setIsReadOnly(true);
        }

        setSummaryId(summary.id);
        setSummaryNumber(summary.summaryNumber);
        setSalesRepId(summary.salesRepId ?? "");
        setInvoiceNumbers(summary.invoiceNumbers ?? "");
        setInvoiceDate(localDate(summary.invoiceDate));
        setRemarks(summary.remarks ?? "");

        const existingLines: LoadingSummaryLine[] = (
          summary.items ?? []
        ).map((item) => ({
          localId: item.id,
          productId: item.productId,
          unitRate: String(item.unitRate ?? 0),
          caseQuantity: String(item.caseQuantity ?? 0),
          unitQuantity: String(item.unitQuantity ?? 0),
          freeQuantity: String(item.freeQuantity ?? 0),
          returnQuantity: String(item.returnQuantity ?? 0),
          returnFreeQuantity: String(item.returnFreeQuantity ?? 0),
        }));

        setLines(existingLines);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load Loading Summary.",
        );
      } finally {
        setLoadingSummary(false);
      }
    }

    loadSummary();
  }, []);

  // ---------------------------------------------
  // CLOSE PRODUCT DROPDOWN
  // ---------------------------------------------

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        productSearchRef.current &&
        !productSearchRef.current.contains(event.target as Node)
      ) {
        setShowProductOptions(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside,
      );
    };
  }, []);

  // ---------------------------------------------
  // CALCULATIONS
  // ---------------------------------------------

  const calculatedLines = useMemo<CalculatedLine[]>(() => {
    return lines.map((line) => {
      const product = options.products.find(
        (item) => item.id === line.productId,
      );

      const unitsPerCase = numeric(product?.unitsPerCase);

      const invoiceQuantity =
        numeric(line.caseQuantity) * unitsPerCase +
        numeric(line.unitQuantity);

      const totalQuantity =
        invoiceQuantity + numeric(line.freeQuantity);

      const returnQuantity = numeric(line.returnQuantity);
      const returnFreeQuantity = numeric(line.returnFreeQuantity);

      const netStockDeduction =
        totalQuantity - returnQuantity - returnFreeQuantity;

        

      const netSalesQuantity =
        invoiceQuantity - returnQuantity;

      const lineAmount =
        netSalesQuantity * numeric(line.unitRate);

      const availableStock = numeric(product?.availableStock);

      return {
        ...line,
        product,
        invoiceQuantity,
        totalQuantity,
        netStockDeduction,
        netSalesQuantity,
        lineAmount,
        availableStock,
      };
    });
  }, [lines, options.products]);

  const totals = useMemo(() => {
    return calculatedLines.reduce(
      (acc, line) => {
        acc.invoiceQuantity += line.invoiceQuantity;
        acc.totalQuantity += line.totalQuantity;
        acc.netStockDeduction += line.netStockDeduction;
        acc.totalSalesAmount +=
          line.invoiceQuantity * numeric(line.unitRate);
        acc.totalReturnAmount +=
          numeric(line.returnQuantity) * numeric(line.unitRate);
        acc.netSalesAmount += line.lineAmount;
        

        return acc;
      },
      {
        invoiceQuantity: 0,
        totalQuantity: 0,
        netStockDeduction: 0,
        totalSalesAmount: 0,
        totalReturnAmount: 0,
        netSalesAmount: 0,
      },
    );
  }, [calculatedLines]);

  // ---------------------------------------------
  // PRODUCT SEARCH
  // ---------------------------------------------

  const filteredProducts = useMemo(() => {
    const search = productSearch.trim().toLowerCase();

    if (!search) return options.products.slice(0, 10);

    return options.products
      .filter(
        (product) =>
          product.productName.toLowerCase().includes(search) ||
          product.sku.toLowerCase().includes(search),
      )
      .slice(0, 10);
  }, [productSearch, options.products]);

  function updateFormLine(
    field: keyof LoadingSummaryLine,
    value: string,
  ) {
    setFormLine((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function selectProduct(product: Product) {
    setFormLine({
      ...emptyLine,
      productId: product.id,
      unitRate: String(product.sellingPrice ?? 0),
      localId: "",
    });

    setProductSearch(product.productName);
    setShowProductOptions(false);
  }

  function addProduct() {
    setError("");
    setSuccess("");

    if (!formLine.productId) {
      setError("Please select a product.");
      return;
    }

    const product = options.products.find(
      (item) => item.id === formLine.productId,
    );

    if (!product) {
      setError("Selected product was not found.");
      return;
    }

    const alreadyExists = lines.some(
      (line) => line.productId === formLine.productId,
    );

    if (alreadyExists) {
      setError(
        "This product is already added. Update its existing row instead.",
      );
      return;
    }

    const invoiceQuantity =
      numeric(formLine.caseQuantity) *
        numeric(product.unitsPerCase) +
      numeric(formLine.unitQuantity);

    const freeQuantity = numeric(formLine.freeQuantity);

    const totalQuantity = invoiceQuantity + freeQuantity;

    // if (totalQuantity <= 0) {
    //   setError("Invoice quantity and Free quantity cannot both be zero.");
    //   return;
    // }

    // if (totalQuantity > numeric(product.availableStock)) {
    //   setError(
    //     `${product.productName}: Insufficient stock. Available: ${product.availableStock}, Required: ${totalQuantity}.`
    //   );
    //   return;
    // }

    if (totalQuantity > numeric(product.availableStock)) {
      toast.error("Insufficient Stock", {
        description: `${product.productName}: Available ${product.availableStock}, Required ${totalQuantity}.`,
      });
      return;
    }

    if (invoiceQuantity + freeQuantity <= 0) {
      setError("Invoice quantity and Free quantity cannot both be zero.");
      return;
    }

    if (numeric(formLine.unitRate) < 0) {
      setError("Unit Rate cannot be negative.");
      return;
    }

    setLines((previous) => [
      ...previous,
      {
        ...formLine,
        localId: crypto.randomUUID(),
      },
    ]);

    setFormLine({ ...emptyLine });
    setProductSearch("");
  }

  // function updateLine(
  //   localId: string,
  //   field: keyof LoadingSummaryLine,
  //   value: string,
  // ) {
  //   setLines((previous) =>
  //     previous.map((line) =>
  //       line.localId === localId
  //         ? { ...line, [field]: value }
  //         : line,
  //     ),
  //   );
  //   setError("");
  // }

  function updateLine(
  localId: string,
  field: keyof LoadingSummaryLine,
  value: string,
) {
  setLines((previous) =>
    previous.map((line) =>
      line.localId === localId
        ? { ...line, [field]: value }
        : line,
    ),
  );

  setError("");
}

  function removeLine(localId: string) {
    setLines((previous) =>
      previous.filter((line) => line.localId !== localId),
    );
  }

  // ---------------------------------------------
  // VALIDATION
  // ---------------------------------------------

  function validateForm() {
    if (!salesRepId) {
      return "Please select a Sales Representative.";
    }

    if (!invoiceDate) {
      return "Please select Invoice Date.";
    }

    if (lines.length === 0) {
      return "Please add at least one product.";
    }

    for (const line of calculatedLines) {
      if (!line.product) {
        return "One or more selected products are invalid.";
      }

      // if (line.netStockDeduction > line.availableStock) {
      //   return `${line.product.productName}: Insufficient stock. Available: ${line.availableStock}, Required: ${line.netStockDeduction}.`;
      //   }

      if (line.netStockDeduction > line.availableStock) {
        return `${line.product.productName}: Insufficient stock. Available: ${line.availableStock}, Required: ${line.netStockDeduction}.`;
      }

      if (
        numeric(line.caseQuantity) < 0 ||
        numeric(line.unitQuantity) < 0 ||
        numeric(line.freeQuantity) < 0 ||
        numeric(line.returnQuantity) < 0 ||
        numeric(line.returnFreeQuantity) < 0
      ) {
        return `Quantities cannot be negative: ${line.product.productName}`;
      }

      if (numeric(line.unitRate) < 0) {
        return `Unit Rate cannot be negative: ${line.product.productName}`;
      }

      if (line.invoiceQuantity + numeric(line.freeQuantity) <= 0) {
        return `Total quantity must be greater than zero: ${line.product.productName}`;
      }

      if (numeric(line.returnQuantity) > line.invoiceQuantity) {
        return `Return quantity cannot exceed invoice quantity: ${line.product.productName}`;
      }

      if (
        numeric(line.returnFreeQuantity) >
        numeric(line.freeQuantity)
      ) {
        return `Return Free cannot exceed Free quantity: ${line.product.productName}`;
      }
    }

    return "";
  }

  // ---------------------------------------------
  // SAVE DRAFT
  // ---------------------------------------------

  async function saveDraft() {
    setError("");
    setSuccess("");

    if (isReadOnly) {
      setError("This Loading Summary cannot be edited.");
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      toast.error("Validation Error", {
        description: validationError,
      });
      return;
    }

    const payload = {
      salesRepId,
      invoiceNumbers: invoiceNumbers.trim() || null,
      invoiceDate: new Date(
        `${invoiceDate}T00:00:00`,
      ).toISOString(),
      remarks: remarks.trim() || null,
      items: calculatedLines.map((line) => ({
        productId: line.productId,
        unitRate: numeric(line.unitRate),
        caseQuantity: numeric(line.caseQuantity),
        unitQuantity: numeric(line.unitQuantity),
        freeQuantity: numeric(line.freeQuantity),
        returnQuantity: numeric(line.returnQuantity),
        returnFreeQuantity: numeric(line.returnFreeQuantity),
      })),
    };

    try {
      setSaving(true);

      const isEditing = Boolean(summaryId);

      const response = await fetch(
        isEditing
          ? `/api/v1/loading-summaries/${encodeURIComponent(summaryId!)}`
          : "/api/v1/loading-summaries",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save Loading Summary.",
        );
      }

      setSuccess("Loading Summary saved successfully.");

      router.push("/loading-summaries");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save Loading Summary.",
      );
    } finally {
      setSaving(false);
    }
  }

// post Loading Summary

  async function postLoadingSummary() {
  if (!summaryId) {
    setError("Please save the Loading Summary as a draft first.");
    return;
  }

  if (isReadOnly) {
    setError("This Loading Summary has already been posted.");
    return;
  }

  const validationError = validateForm();

  if (validationError) {
    toast.error("Validation Error", {
      description: validationError,
    });
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to post this Loading Summary? Inventory will be updated and this action cannot be undone."
  );

  if (!confirmed) return;

  try {
    setPosting(true);
    setError("");
    setSuccess("");

    const response = await fetch(
      `/api/v1/loading-summaries/${encodeURIComponent(summaryId)}/post`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to post Loading Summary."
      );
    }

    setSuccess("Loading Summary posted successfully.");

    router.push("/loading-summaries");
    router.refresh();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to post Loading Summary."
    );
  } finally {
    setPosting(false);
  }
}

  // ---------------------------------------------
  // LOADING STATES
  // ---------------------------------------------

  if (loadingOptions || loadingSummary) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Loading Loading Summary...
        </div>
      </div>
    );
  }

  // ---------------------------------------------
  // FORM UI
  // ---------------------------------------------

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={() => router.push("/loading-summaries")}
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Loading Summaries
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            {summaryId ? "Edit Loading Summary" : "New Loading Summary"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage sales representative loading and return details.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {summaryNumber && (
            <div className="rounded-lg border border-gray-200 bg-white px-4 py-2">
              <p className="text-[10px] font-semibold uppercase text-gray-400">
                Summary Number
              </p>
              <p className="text-sm font-bold text-gray-800">
                {summaryNumber}
              </p>
            </div>
          )}

          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              isReadOnly
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {isReadOnly ? "POSTED / READ ONLY" : "DRAFT"}
          </span>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* BASIC INFORMATION */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-2">
          <Package className="h-5 w-5 text-indigo-600" />
          <h2 className="font-semibold text-gray-900">
            Loading Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className={labelClass}>
              Sales Representative <span className="text-red-500">*</span>
            </label>

            <select
              className={inputClass}
              value={salesRepId}
              disabled={isReadOnly}
              onChange={(e) => setSalesRepId(e.target.value)}
            >
              <option value="">Select Sales Representative</option>
              {options.salesReps.map((rep) => (
                <option key={rep.id} value={rep.id}>
                  {rep.repName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>Invoice Date *</label>
            <input
              type="date"
              className={inputClass}
              value={invoiceDate}
              disabled={isReadOnly}
              onChange={(e) => setInvoiceDate(e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>Invoice Numbers</label>
            <input
              type="text"
              className={inputClass}
              placeholder="Enter invoice numbers"
              value={invoiceNumbers}
              disabled={isReadOnly}
              onChange={(e) => setInvoiceNumbers(e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>Remarks</label>
            <input
              type="text"
              className={inputClass}
              placeholder="Optional remarks"
              value={remarks}
              disabled={isReadOnly}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* ADD PRODUCT */}

      {!isReadOnly && (
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-5">
            <h2 className="font-semibold text-gray-900">
              Add Products
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Select a product and enter invoice quantities.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
            <div
              className="relative xl:col-span-2"
              ref={productSearchRef}
            >
              <label className={labelClass}>Product *</label>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                <input
                  type="text"
                  className={`${inputClass} pl-9`}
                  placeholder="Search product or SKU..."
                  value={productSearch}
                  onFocus={() => setShowProductOptions(true)}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setShowProductOptions(true);
                    setFormLine({ ...emptyLine });
                  }}
                />
              </div>

              {showProductOptions && (
                <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                  {filteredProducts.length === 0 ? (
                    <p className="p-3 text-sm text-gray-500">
                      No products found.
                    </p>
                  ) : (
                    filteredProducts.map((product) => (
                      <button
                        type="button"
                        key={product.id}
                        onClick={() => selectProduct(product)}
                        className="block w-full border-b border-gray-100 px-3 py-3 text-left last:border-0 hover:bg-indigo-50"
                      >
                        <p className="text-sm font-semibold text-gray-800">
                          {product.productName}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {product.sku} · {product.baseUnit}
                          {product.caseName
                            ? ` · ${product.caseName}`
                            : ""}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div>
              <label className={labelClass}>Unit Rate (LKR)</label>
              <input
                type="number"
                min="0"
                step="0.0001"
                className={inputClass}
                value={formLine.unitRate}
                disabled={!formLine.productId}
                onChange={(e) =>
                  updateFormLine("unitRate", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Invoice Cases</label>
              <input
                type="number"
                min="0"
                step="0.001"
                className={inputClass}
                value={formLine.caseQuantity}
                disabled={!formLine.productId}
                onChange={(e) =>
                  updateFormLine("caseQuantity", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Invoice Units</label>
              <input
                type="number"
                min="0"
                step="0.001"
                className={inputClass}
                value={formLine.unitQuantity}
                disabled={!formLine.productId}
                onChange={(e) =>
                  updateFormLine("unitQuantity", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Free Qty</label>
              <input
                type="number"
                min="0"
                step="0.001"
                className={inputClass}
                value={formLine.freeQuantity}
                disabled={!formLine.productId}
                onChange={(e) =>
                  updateFormLine("freeQuantity", e.target.value)
                }
              />
            </div>
          </div>

          {formLine.productId && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-indigo-50 p-3">
              <div className="text-xs text-indigo-700">
                <span className="font-semibold">
                  {options.products.find(
                    (p) => p.id === formLine.productId,
                  )?.productName}
                </span>
                <span className="ml-2">
                  1 Case ={" "}
                  {options.products.find(
                    (p) => p.id === formLine.productId,
                  )?.unitsPerCase} Units
                </span>
              </div>

              <button
                type="button"
                onClick={addProduct}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </button>
            </div>
          )}
        </section>
      )}

      {/* PRODUCT TABLE */}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 p-5">
          <div>
            <h2 className="font-semibold text-gray-900">
              Loading Summary Items
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {lines.length} product(s) added
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Unit Rate</th>
                <th className="px-4 py-3">Inv. Case</th>
                <th className="px-4 py-3">Inv. Unit</th>
                <th className="px-4 py-3">Free Qty</th>
                <th className="px-4 py-3">Total Qty</th>
                <th className="px-4 py-3">Return</th>
                <th className="px-4 py-3">Return Free</th>
                <th className="px-4 py-3">Net Stock</th>
                <th className="px-4 py-3">Line Amount</th>
                {!isReadOnly && (
                  <th className="px-4 py-3 text-right">Action</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-gray-500">
              {calculatedLines.map((line) => (
                <tr key={line.localId} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-800">
                      {line.product?.productName ?? "Unknown Product"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {line.product?.sku}
                    </p>
                  </td>

                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.0001"
                      disabled={isReadOnly}
                      value={line.unitRate}
                      onChange={(e) =>
                        updateLine(
                          line.localId,
                          "unitRate",
                          e.target.value,
                        )
                      }
                      className="w-28 rounded-md border border-gray-200 px-2 py-2 text-sm disabled:bg-gray-100"
                    />
                  </td>

                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      disabled={isReadOnly}
                      value={line.caseQuantity}
                      onChange={(e) =>
                        updateLine(
                          line.localId,
                          "caseQuantity",
                          e.target.value,
                        )
                      }
                      className="w-20 rounded-md border border-gray-200 px-2 py-2 text-sm disabled:bg-gray-100"
                    />
                  </td>

                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      disabled={isReadOnly}
                      value={line.unitQuantity}
                      onChange={(e) =>
                        updateLine(
                          line.localId,
                          "unitQuantity",
                          e.target.value,
                        )
                      }
                      className="w-20 rounded-md border border-gray-200 px-2 py-2 text-sm disabled:bg-gray-100"
                    />
                  </td>

                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      disabled={isReadOnly}
                      value={line.freeQuantity}
                      onChange={(e) =>
                        updateLine(
                          line.localId,
                          "freeQuantity",
                          e.target.value,
                        )
                      }
                      className="w-20 rounded-md border border-gray-200 px-2 py-2 text-sm disabled:bg-gray-100"
                    />
                  </td>

                  <td className="px-4 py-3 font-medium text-gray-700">
                    {line.totalQuantity.toLocaleString("en-LK")}
                  </td>

                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      disabled={isReadOnly}
                      value={line.returnQuantity}
                      onChange={(e) =>
                        updateLine(
                          line.localId,
                          "returnQuantity",
                          e.target.value,
                        )
                      }
                      className="w-20 rounded-md border border-gray-200 px-2 py-2 text-sm disabled:bg-gray-100"
                    />
                  </td>

                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.001"
                      disabled={isReadOnly}
                      value={line.returnFreeQuantity}
                      onChange={(e) =>
                        updateLine(
                          line.localId,
                          "returnFreeQuantity",
                          e.target.value,
                        )
                      }
                      className="w-20 rounded-md border border-gray-200 px-2 py-2 text-sm disabled:bg-gray-100"
                    />
                  </td>

                  {/* <td className="px-4 py-3 font-semibold text-indigo-700">
                    {line.netStockDeduction.toLocaleString("en-LK")}
                  </td> */}

                  <td className="px-4 py-3">
                    <p
                      className={`font-semibold ${
                        line.netStockDeduction > line.availableStock
                          ? "text-red-600"
                          : "text-indigo-700"
                      }`}
                    >
                      {line.netStockDeduction.toLocaleString("en-LK")}
                    </p>

                    {line.netStockDeduction > line.availableStock && (
                      <p className="mt-1 text-xs font-medium text-red-600">
                        Exceeded by{" "}
                        {(
                          line.netStockDeduction - line.availableStock
                        ).toLocaleString("en-LK")}
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-3 font-semibold text-gray-800">
                    {money(line.lineAmount)}
                  </td>

                  {!isReadOnly && (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeLine(line.localId)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        title="Remove product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}

              {calculatedLines.length === 0 && (
                <tr>
                  <td
                    colSpan={isReadOnly ? 10 : 11}
                    className="px-4 py-14 text-center"
                  >
                    <Package className="mx-auto mb-3 h-8 w-8 text-gray-300" />
                    <p className="text-sm font-medium text-gray-500">
                      No products added yet.
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Search and add products above.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* SUMMARY */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            Invoice Quantity
          </p>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {totals.invoiceQuantity.toLocaleString("en-LK")}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            Total Loaded Quantity
          </p>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {totals.totalQuantity.toLocaleString("en-LK")}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            Net Stock Deduction
          </p>
          <p className="mt-2 text-xl font-bold text-indigo-600">
            {totals.netStockDeduction.toLocaleString("en-LK")}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs font-medium text-gray-500">
            Net Sales Amount
          </p>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {money(totals.netSalesAmount)}
          </p>
        </div>
      </section>

      {/* AMOUNT SUMMARY */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 font-semibold text-gray-900">
          Sales Calculation
        </h2>

        <div className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-gray-500">
              Gross Invoice Amount
            </span>
            <span className="font-medium text-gray-800">
              {money(totals.totalSalesAmount)}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-gray-500">
              Return Amount
            </span>
            <span className="font-medium text-red-600">
              - {money(totals.totalReturnAmount)}
            </span>
          </div>

          <div className="border-t border-gray-200 pt-3">
            <div className="flex justify-between gap-4">
              <span className="font-semibold text-gray-800">
                Net Sales Amount
              </span>
              <span className="text-xl font-bold text-indigo-600">
                {money(totals.netSalesAmount)}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs text-gray-400">
          Return Free quantities affect stock deduction only. They do not
          reduce the sales amount.
        </p>
      </section>

    {/* ACTIONS */}

    <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row">
    <button
        type="button"
        onClick={() => router.push("/loading-summaries")}
        disabled={saving || posting}
        className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60"
    >
        Cancel
    </button>

    {!isReadOnly && (
        <div className="flex flex-col gap-3 sm:flex-row">
        {/* POST BUTTON */}
        {summaryId && (
            <button
            type="button"
            onClick={postLoadingSummary}
            disabled={saving || posting || calculatedLines.some((line) => line.netStockDeduction > line.availableStock) }
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
            {posting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
                <Package className="h-4 w-4" />
            )}

            {posting ? "Posting..." : "Post Loading Summary"}
            </button>
        )}

        {/* SAVE DRAFT BUTTON */}
        <button
            type="button"
            onClick={saveDraft}
            disabled={saving || posting || lines.length === 0 || calculatedLines.some((line) => line.netStockDeduction > line.availableStock)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
            {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
            <Save className="h-4 w-4" />
            )}

            {saving
            ? "Saving..."
            : summaryId
                ? "Update Draft"
                : "Save Draft"}
        </button>
        </div>
    )}
    </div>

    </div>
  );
}
