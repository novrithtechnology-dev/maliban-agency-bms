import {
  ShoppingCart,
  TrendingUp,
  Package,
  Clock,
} from "lucide-react";

const cards = [
  {
    title: "Total Purchases",
    value: "LKR 485,250",
    change: "12.8% this month",
    icon: ShoppingCart,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
  },
  {
    title: "Total Sales",
    value: "LKR 628,400",
    change: "8.4% this month",
    icon: TrendingUp,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  {
    title: "Inventory Items",
    value: "1,248",
    change: "32 low stock items",
    icon: Package,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  {
    title: "Outstanding Credit",
    value: "LKR 96,750",
    change: "12 pending bills",
    icon: Clock,
    color: "text-red-600",
    bg: "bg-red-50",
  },
];

export default function OverviewCards() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="rounded-xl border border-gray-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {card.title}
              </p>

              <div
                className={`rounded-xl p-2.5 ${card.bg} ${card.color}`}
              >
                <Icon size={19} />
              </div>
            </div>

            <h3 className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
              {card.value}
            </h3>

            <p className={`mt-2 text-xs font-medium ${card.color}`}>
              {card.change}
            </p>
          </div>
        );
      })}
    </div>
  );
}