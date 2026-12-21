import OverviewCards from "@/components/dashboard/overview-cards";
import SalesChart from "@/components/dashboard/sales-chart";
import RecentTransactions from "@/components/dashboard/recent-transactions";
import LowStockAlerts from "@/components/dashboard/low-stock-alerts";
import { Suspense } from "react";
import { io } from "next/cache";

async function CurrentMonth() {
  await io();

  const currentMonth = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date());

  return <>{currentMonth}</>;
}

export default function DashboardPage() {

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Good morning, Sumal 👋
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700">
          <Suspense fallback="Loading...">
            <CurrentMonth />
          </Suspense>
        </div>
      </div>

      {/* Statistics */}
      <OverviewCards />

      {/* Charts and Transactions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.8fr_1fr]">
        <SalesChart />

        <RecentTransactions />
      </div>

      {/* Low Stock */}
      <LowStockAlerts />
    </div>
  );
}