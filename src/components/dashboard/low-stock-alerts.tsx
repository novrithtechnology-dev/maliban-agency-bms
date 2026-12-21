import { AlertTriangle } from "lucide-react";

const products = [
  {
    name: "Premium Rice 5kg",
    category: "Groceries",
    available: "8 units",
    reorder: "20 units",
    status: "Low stock",
  },
  {
    name: "Cooking Oil 1L",
    category: "Groceries",
    available: "12 units",
    reorder: "25 units",
    status: "Low stock",
  },
  {
    name: "Paper Cups 250ml",
    category: "Packaging",
    available: "5 packs",
    reorder: "15 packs",
    status: "Critical",
  },
];

export default function LowStockAlerts() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">
            Low Stock Alerts
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            Products that need restocking
          </p>
        </div>

        <button className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-indigo-700">
          Manage stock
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-xs">
          <thead className="bg-gray-50 text-[10px] uppercase text-gray-500">
            <tr>
              <th className="rounded-l-lg px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Reorder Level</th>
              <th className="rounded-r-lg px-4 py-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {products.map((product) => (
              <tr
                key={product.name}
                className="border-b border-gray-100 last:border-0"
              >
                <td className="px-4 py-4 font-semibold text-gray-800">
                  {product.name}
                </td>

                <td className="px-4 py-4 text-gray-500">
                  {product.category}
                </td>

                <td className="px-4 py-4 text-gray-600">
                  {product.available}
                </td>

                <td className="px-4 py-4 text-gray-600">
                  {product.reorder}
                </td>

                <td className="px-4 py-4">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-medium ${
                      product.status === "Critical"
                        ? "bg-red-50 text-red-600"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    <AlertTriangle size={11} />

                    {product.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}