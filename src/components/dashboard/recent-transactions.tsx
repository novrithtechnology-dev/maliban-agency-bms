const transactions = [
  {
    title: "Purchase #PUR-1042",
    customer: "ABC Suppliers",
    amount: "LKR 45,500",
    status: "Completed",
  },
  {
    title: "Sale #SAL-2088",
    customer: "Walk-in Customer",
    amount: "LKR 8,750",
    status: "Completed",
  },
  {
    title: "Credit #CR-0312",
    customer: "Kamal Stores",
    amount: "LKR 12,000",
    status: "Pending",
  },
  {
    title: "Cheque #CHQ-0081",
    customer: "City Traders",
    amount: "LKR 25,000",
    status: "Pending",
  },
];

export default function RecentTransactions() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">
          Recent Transactions
        </h3>

        <button className="text-xs font-medium text-indigo-600">
          View all →
        </button>
      </div>

      <div>
        {transactions.map((item) => (
          <div
            key={item.title}
            className="flex items-center justify-between gap-3 border-b border-gray-100 py-4 last:border-0"
          >
            <div>
              <p className="text-xs font-semibold text-gray-800">
                {item.title}
              </p>

              <p className="mt-1 text-[11px] text-gray-400">
                {item.customer}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-semibold text-gray-800">
                {item.amount}
              </p>

              <p
                className={`mt-1 text-[10px] font-medium ${
                  item.status === "Completed"
                    ? "text-emerald-600"
                    : "text-amber-600"
                }`}
              >
                {item.status}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}