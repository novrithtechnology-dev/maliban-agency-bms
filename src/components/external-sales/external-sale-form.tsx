
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Loader2,
  FileText,
  CalendarDays,
  MapPin,
  Route,
  Calculator,
  AlertCircle,
  Pencil,
  X,
} from "lucide-react";

interface DealerItem {
  rowId: string;
  dealerName: string;
  billNumber: string;
  grossSale: string;
  discount: string;
  marketReturn: string;
  cashCollection: string;
  chequeNumber: string;
  chequeAmount: string;
}

interface CalculatedDealerItem extends DealerItem {
  netSale: number;
  creditGiven: number;
}

function createDealerItem(): DealerItem {
  return {
    rowId: "",
    dealerName: "",
    billNumber: "",
    grossSale: "0",
    discount: "0",
    marketReturn: "0",
    cashCollection: "0",
    chequeNumber: "",
    chequeAmount: "0",
  };
}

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

function localDate() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

const inputClass =
  "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-gray-600";

export default function ExternalSaleForm() {
  const router = useRouter();

  // Summary information
  const [summaryDate, setSummaryDate] = useState(localDate());
  const [areaName, setAreaName] = useState("");
  const [routeName, setRouteName] = useState("");
  const [notes, setNotes] = useState("");

  // Dealer entries
  const [items, setItems] = useState<DealerItem[]>([]);
  const [formItem, setFormItem] = useState<DealerItem>(
    createDealerItem(),
  );
  const [editingId, setEditingId] = useState<string | null>(null);

  // UI states
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // ---------------------------------------------
  // CALCULATIONS
  // ---------------------------------------------

  function calculateNetSale(item: DealerItem) {
    return (
      numeric(item.grossSale) -
      numeric(item.discount) -
      numeric(item.marketReturn)
    );
  }

  function calculateCredit(item: DealerItem) {
    return (
      calculateNetSale(item) -
      numeric(item.cashCollection) -
      numeric(item.chequeAmount)
    );
  }

  const calculatedItems = useMemo<CalculatedDealerItem[]>(() => {
    return items.map((item) => {
      const netSale =
        numeric(item.grossSale) -
        numeric(item.discount) -
        numeric(item.marketReturn);

      const creditGiven =
        netSale -
        numeric(item.cashCollection) -
        numeric(item.chequeAmount);

      return {
        ...item,
        netSale,
        creditGiven,
      };
    });
  }, [items]);

  const formNetSale = calculateNetSale(formItem);
  const formCreditGiven = calculateCredit(formItem);

  const totals = useMemo(() => {
    return calculatedItems.reduce(
      (result, item) => {
        result.grossSale += numeric(item.grossSale);
        result.discount += numeric(item.discount);
        result.marketReturn += numeric(item.marketReturn);
        result.netSale += item.netSale;
        result.creditGiven += item.creditGiven;
        result.cashCollection += numeric(item.cashCollection);
        result.chequeAmount += numeric(item.chequeAmount);

        return result;
      },
      {
        grossSale: 0,
        discount: 0,
        marketReturn: 0,
        netSale: 0,
        creditGiven: 0,
        cashCollection: 0,
        chequeAmount: 0,
      },
    );
  }, [calculatedItems]);

  // ---------------------------------------------
  // DEALER ITEM FORM
  // ---------------------------------------------

  function updateFormItem(
    field: keyof DealerItem,
    value: string,
  ) {
    setFormItem((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function resetItemForm() {
    setFormItem(createDealerItem());
    setEditingId(null);
    setError("");
  }

  function startNewItem() {
    resetItemForm();
  }

  function editItem(item: DealerItem) {
    setFormItem({ ...item });
    setEditingId(item.rowId);
    setError("");
  }

  function saveItem() {
    setError("");

    if (!formItem.dealerName.trim()) {
      setError("Please enter the dealer name.");
      return;
    }

    const monetaryValues = [
      formItem.grossSale,
      formItem.discount,
      formItem.marketReturn,
      formItem.cashCollection,
      formItem.chequeAmount,
    ];

    if (
      monetaryValues.some(
        (value) =>
          value.trim() === "" ||
          !Number.isFinite(Number(value)),
      )
    ) {
      setError("Please enter valid monetary values.");
      return;
    }

    if (monetaryValues.some((value) => numeric(value) < 0)) {
      setError("Dealer amounts cannot be negative.");
      return;
    }

    if (formNetSale < 0) {
      setError(
        "Net Sale cannot be negative. Check Gross Sale, Discount and Market Return.",
      );
      return;
    }

    if (
      numeric(formItem.cashCollection) +
        numeric(formItem.chequeAmount) >
      formNetSale
    ) {
      setError(
        "Cash Collection and Cheque Amount cannot exceed Net Sale.",
      );
      return;
    }

    if (editingId) {
      setItems((previous) =>
        previous.map((item) =>
          item.rowId === editingId
            ? { ...formItem, rowId: editingId }
            : item,
        ),
      );
    } else {
      setItems((previous) => [
        ...previous,
        {
          ...formItem,
          rowId: crypto.randomUUID(),
        },
      ]);
    }

    resetItemForm();
  }

  function removeItem(rowId: string) {
    setItems((previous) =>
      previous.filter((item) => item.rowId !== rowId),
    );

    if (editingId === rowId) {
      resetItemForm();
    }
  }

  // ---------------------------------------------
  // VALIDATION
  // ---------------------------------------------

  function validateForm() {
    if (!summaryDate) {
      setError("Please select a summary date.");
      return false;
    }

    if (items.length === 0) {
      setError("Please add at least one dealer entry.");
      return false;
    }

    if (editingId) {
      setError(
        "Please update or cancel the current dealer entry before saving.",
      );
      return false;
    }

    for (const item of calculatedItems) {
      if (!item.dealerName.trim()) {
        setError("Dealer name is required for every entry.");
        return false;
      }

      if (item.netSale < 0) {
        setError(
          `Net Sale cannot be negative for dealer: ${item.dealerName}.`,
        );
        return false;
      }

      const values = [
        item.grossSale,
        item.discount,
        item.marketReturn,
        item.cashCollection,
        item.chequeAmount,
      ];

      if (
        values.some(
          (value) =>
            value.trim() === "" ||
            !Number.isFinite(Number(value)) ||
            numeric(value) < 0,
        )
      ) {
        setError(
          `Please check the monetary values for dealer: ${item.dealerName}.`,
        );
        return false;
      }

      if (
        numeric(item.cashCollection) +
          numeric(item.chequeAmount) >
        item.netSale
      ) {
        setError(
          `Cash and cheque collections cannot exceed Net Sale for dealer: ${item.dealerName}.`,
        );
        return false;
      }
    }

    return true;
  }

  // ---------------------------------------------
  // SAVE EXTERNAL SALES SUMMARY
  // ---------------------------------------------

//   async function saveSummary() {
//     setError("");

//     if (!validateForm()) return;

//     const payload = {
//       summaryDate: new Date(
//         `${summaryDate}T00:00:00`,
//       ).toISOString(),

//       areaName: areaName.trim() || null,
//       routeName: routeName.trim() || null,
//       notes: notes.trim() || null,

//       items: calculatedItems.map((item) => ({
//         dealerName: item.dealerName.trim(),
//         billNumber: item.billNumber.trim() || null,
//         grossSale: numeric(item.grossSale),
//         discount: numeric(item.discount),
//         marketReturn: numeric(item.marketReturn),

//         // UI calculated credit value
//         creditGiven: item.creditGiven,

//         cashCollection: numeric(item.cashCollection),
//         chequeNumber: item.chequeNumber.trim() || null,
//         chequeAmount: numeric(item.chequeAmount),
//       })),
//     };

//     try {
//       setSaving(true);

//       const response = await fetch("/api/v1/external-sales", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify(payload),
//       });

//       const result = await response.json();

//       if (!response.ok || !result.success) {
//         throw new Error(
//           result.message || "Unable to save External Sales Summary.",
//         );
//       }

//       router.push("/external-sales");
//       router.refresh();
//     } catch (err) {
//       setError(
//         err instanceof Error
//           ? err.message
//           : "Something went wrong while saving.",
//       );
//     } finally {
//       setSaving(false);
//     }
//   }


async function saveSummary() {
  if (saving) return;

  setError("");

  if (!validateForm()) return;

  const payload = {
    summaryDate: new Date(
      `${summaryDate}T00:00:00`,
    ).toISOString(),

    areaName: areaName.trim() || null,
    routeName: routeName.trim() || null,
    notes: notes.trim() || null,

    items: calculatedItems.map((item) => ({
      dealerName: item.dealerName.trim(),
      billNumber: item.billNumber.trim() || null,
      grossSale: numeric(item.grossSale),
      discount: numeric(item.discount),
      marketReturn: numeric(item.marketReturn),

      // UI calculated credit value
      creditGiven: item.creditGiven,

      cashCollection: numeric(item.cashCollection),
      chequeNumber: item.chequeNumber.trim() || null,
      chequeAmount: numeric(item.chequeAmount),
    })),
  };

  try {
    setSaving(true);

    const response = await fetch("/api/v1/external-sales", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to save External Sales Summary.",
      );
    }

    // Clear form only after successful POST
    setSummaryDate(localDate());
    setAreaName("");
    setRouteName("");
    setNotes("");
    setItems([]);
    setFormItem(createDealerItem());
    setEditingId(null);
    setError("");

    // Navigate without keeping the submitted form in history
    router.replace("/external-sales");
    router.refresh();

  } catch (err) {
    // Keep entered data if saving fails
    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong while saving.",
    );
  } finally {
    setSaving(false);
  }
}


  // ---------------------------------------------
  // LOADING / FORM UI
  // ---------------------------------------------

  return (
    <div className="space-y-6 pb-10">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={() => router.push("/external-sales")}
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
          >
            <ArrowLeft size={16} />
            Back to External Sales
          </button>

          <h1 className="text-2xl font-bold text-gray-900">
            New External Sales Summary
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Create a summary and manage dealer bill entries.
          </p>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* SUMMARY INFORMATION */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-2">
          <FileText size={18} className="text-indigo-600" />

          <h2 className="text-sm font-semibold text-gray-900">
            Summary Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <div>
            <label className={labelClass}>
              Summary Date <span className="text-red-500">*</span>
            </label>

            <div className="relative">
              <CalendarDays
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="date"
                value={summaryDate}
                onChange={(event) =>
                  setSummaryDate(event.target.value)
                }
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Area</label>

            <div className="relative">
              <MapPin
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={areaName}
                onChange={(event) => setAreaName(event.target.value)}
                maxLength={150}
                placeholder="Enter area name"
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Route</label>

            <div className="relative">
              <Route
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={routeName}
                onChange={(event) => setRouteName(event.target.value)}
                maxLength={150}
                placeholder="Enter route name"
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          <div className="md:col-span-2 xl:col-span-3">
            <label className={labelClass}>Notes</label>

            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={1000}
              placeholder="Additional notes..."
              className="w-full text-gray-500 rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>
      </section>

      {/* DEALER ENTRIES TABLE */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Dealer Bill Entries
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {items.length} dealer entry(s) added. Select a row to edit.
            </p>
          </div>

          <button
            type="button"
            onClick={startNewItem}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700"
          >
            <Plus size={15} />
            New Dealer Entry
          </button>
        </div>

        {calculatedItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 py-10 text-center">
            <FileText size={30} className="mx-auto text-gray-300" />

            <p className="mt-3 text-sm font-medium text-gray-700">
              No dealer entries added
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Use the form below to add your first dealer entry.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <div className="max-h-[430px] overflow-auto">
              <table className="w-full min-w-[1250px] text-left text-xs">
                <thead className="sticky top-0 z-10 bg-gray-50">
                  <tr className="border-b border-gray-200 text-[10px] uppercase tracking-wide text-gray-500">
                    <th className="px-4 py-3">Dealer</th>
                    <th className="px-3 py-3">Bill No.</th>
                    <th className="px-3 py-3 text-right">Gross Sale</th>
                    <th className="px-3 py-3 text-right">Discount</th>
                    <th className="px-3 py-3 text-right">Market Return</th>
                    <th className="px-3 py-3 text-right">Net Sale</th>
                    <th className="px-3 py-3 text-right">Credit</th>
                    <th className="px-3 py-3 text-right">Cash</th>
                    <th className="px-3 py-3">Cheque No.</th>
                    <th className="px-3 py-3 text-right">Cheque Amount</th>
                    <th className="px-3 py-3 text-center">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {calculatedItems.map((item, index) => {
                    const isEditing = editingId === item.rowId;

                    return (
                      <tr
                        key={item.rowId}
                        onClick={() => editItem(item)}
                        className={`cursor-pointer transition ${
                          isEditing
                            ? "bg-indigo-50"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-800">
                            {index + 1}. {item.dealerName}
                          </p>
                        </td>

                        <td className="px-3 py-3 text-gray-600">
                          {item.billNumber || "-"}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {money(numeric(item.grossSale))}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {money(numeric(item.discount))}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {money(numeric(item.marketReturn))}
                        </td>

                        <td className="px-3 py-3 text-right font-semibold text-indigo-700">
                          {money(item.netSale)}
                        </td>

                        <td className="px-3 py-3 text-right font-semibold text-indigo-700">
                          {money(item.creditGiven)}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {money(numeric(item.cashCollection))}
                        </td>

                        <td className="px-3 py-3 text-gray-600">
                          {item.chequeNumber || "-"}
                        </td>

                        <td className="px-3 py-3 text-right text-gray-600">
                          {money(numeric(item.chequeAmount))}
                        </td>

                        <td
                          className="px-3 py-3 text-center"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => editItem(item)}
                              className="rounded-md p-2 text-indigo-600 hover:bg-indigo-50"
                              title="Edit dealer entry"
                            >
                              <Pencil size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => removeItem(item.rowId)}
                              className="rounded-md p-2 text-red-500 hover:bg-red-50"
                              title="Remove dealer entry"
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
                Dealer Entries:{" "}
                <strong>{items.length}</strong>
              </div>

              <div className="text-right">
                <span className="text-xs font-medium text-gray-600">
                  Total Net Sale
                </span>

                <p className="text-lg font-bold text-indigo-600">
                  {money(totals.netSale)}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ADD / EDIT DEALER ENTRY FORM */}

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
                {editingId ? "Edit Dealer Entry" : "New Dealer Entry"}
              </h2>
            </div>

            <p className="mt-1 text-xs text-gray-500">
              {editingId
                ? "Update the selected dealer bill details."
                : "Enter dealer bill details and add the entry to the summary."}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Dealer Name" required>
            <input
              value={formItem.dealerName}
              onChange={(event) =>
                updateFormItem("dealerName", event.target.value)
              }
              maxLength={150}
              placeholder="Enter dealer name"
              className={inputClass}
            />
          </Field>

          <Field label="Bill Number">
            <input
              value={formItem.billNumber}
              onChange={(event) =>
                updateFormItem("billNumber", event.target.value)
              }
              maxLength={50}
              placeholder="Enter bill number"
              className={inputClass}
            />
          </Field>

          <MoneyInput
            label="Gross Sale (LKR)"
            value={formItem.grossSale}
            onChange={(value) => updateFormItem("grossSale", value)}
          />

          <MoneyInput
            label="Discount (LKR)"
            value={formItem.discount}
            onChange={(value) => updateFormItem("discount", value)}
          />

          <MoneyInput
            label="Market Return (LKR)"
            value={formItem.marketReturn}
            onChange={(value) => updateFormItem("marketReturn", value)}
          />

          <Field label="Net Sale (LKR)">
            <div
              className={`flex h-10 items-center rounded-lg border px-3 text-sm font-semibold ${
                formNetSale < 0
                  ? "border-red-200 bg-red-50 text-red-600"
                  : "border-indigo-100 bg-indigo-50 text-indigo-700"
              }`}
            >
              {money(formNetSale)}
            </div>
          </Field>

          {/* AUTO CALCULATED CREDIT */}

          <Field label="Credit Given (Auto)">
            <div
              className={`flex h-10 items-center rounded-lg border px-3 text-sm font-semibold ${
                formCreditGiven < 0
                  ? "border-red-200 bg-red-50 text-red-600"
                  : "border-green-100 bg-green-50 text-green-700"
              }`}
            >
              {money(formCreditGiven)}
            </div>
          </Field>

          <MoneyInput
            label="Cash Collection (LKR)"
            value={formItem.cashCollection}
            onChange={(value) =>
              updateFormItem("cashCollection", value)
            }
          />

          <Field label="Cheque Number">
            <input
              value={formItem.chequeNumber}
              onChange={(event) =>
                updateFormItem("chequeNumber", event.target.value)
              }
              maxLength={100}
              placeholder="Enter cheque number"
              className={inputClass}
            />
          </Field>

          <MoneyInput
            label="Cheque Amount (LKR)"
            value={formItem.chequeAmount}
            onChange={(value) =>
              updateFormItem("chequeAmount", value)
            }
          />
        </div>

        <div className="mt-5 flex justify-end gap-3 border-t border-gray-100 pt-4">
          {editingId && (
            <button
              type="button"
              onClick={resetItemForm}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-4 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              <X size={14} />
              Cancel
            </button>
          )}

          <button
            type="button"
            onClick={saveItem}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            {editingId ? <Pencil size={14} /> : <Plus size={14} />}
            {editingId ? "Update Entry" : "Add Entry"}
          </button>
        </div>
      </section>

      {/* SUMMARY TOTALS */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Calculator size={18} className="text-indigo-600" />

          <h2 className="text-sm font-semibold text-gray-900">
            Summary Totals
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          <TotalBox
            label="Dealer Entries"
            value={String(items.length)}
          />

          <TotalBox
            label="Gross Sale"
            value={money(totals.grossSale)}
          />

          <TotalBox
            label="Discount"
            value={money(totals.discount)}
          />

          <TotalBox
            label="Market Return"
            value={money(totals.marketReturn)}
          />

          <TotalBox
            label="Net Sale"
            value={money(totals.netSale)}
            highlight
          />

          <TotalBox
            label="Credit Given (Auto)"
            value={money(totals.creditGiven)}
          />

          <TotalBox
            label="Cash Collection"
            value={money(totals.cashCollection)}
          />

          <TotalBox
            label="Cheque Amount"
            value={money(totals.chequeAmount)}
          />
        </div>
      </section>

      {/* SAVE ACTIONS */}

      <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-200 pt-5 sm:flex-row">
        <button
          type="button"
          onClick={() => router.push("/external-sales")}
          disabled={saving}
          className="inline-flex h-11 items-center justify-center rounded-lg border border-gray-200 px-5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={saveSummary}
          disabled={saving || items.length === 0}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}

          {saving ? "Saving..." : "Save Summary"}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------
// REUSABLE FIELD
// ---------------------------------------------

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {children}
    </div>
  );
}

// ---------------------------------------------
// MONEY INPUT
// ---------------------------------------------

function MoneyInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </Field>
  );
}

// ---------------------------------------------
// TOTAL BOX
// ---------------------------------------------

function TotalBox({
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
      className={`rounded-lg border p-3 ${
        highlight
          ? "border-indigo-100 bg-indigo-50"
          : "border-gray-100 bg-gray-50"
      }`}
    >
      <p className="text-[11px] font-medium text-gray-500">
        {label}
      </p>

      <p
        className={`mt-1 text-sm font-bold ${
          highlight ? "text-indigo-700" : "text-gray-800"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
