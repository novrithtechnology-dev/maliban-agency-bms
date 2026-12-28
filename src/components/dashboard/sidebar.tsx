"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Warehouse,
  Monitor,
  TrendingUp,
  Receipt,
  CreditCard,
  BarChart3,
  Settings,
  HelpCircle,
  X,
  ClipboardList,
  Truck,
} from "lucide-react";
import { hasAccess } from "@/lib/auth/access-control";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  role: string;
}



const navigation = [
  {
    label: "WORKSPACE",
    items: [
      {
        key: "dashboard",
        name: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        key: "products",
        name: "Products",
        href: "/master-files/products",
        icon: Package,
      },
      // {
      //   name: "Customers",
      //   href: "/master-files/customers",
      //   icon: ShoppingCart,
      // },
      {
        key: "purchases",
        name: "Purchases",
        href: "/purchases",
        icon: ShoppingCart,
      },
      {
        key: "inventory",
        name: "Inventory",
        href: "/inventory",
        icon: Warehouse,
      },
      {
        key: "Loading Summaries",
        name: "Loading Summaries",
        href: "/loading-summaries",
        icon: Truck,
      },
      {
        key: "external-sales",
        name: "External Sales",
        href: "/external-sales",
        icon: TrendingUp,
      },
      // {
      //   name: "Cheques",
      //   href: "/cheques",
      //   icon: Receipt,
      // },
      // {
      //   name: "Credit Bills",
      //   href: "/credit-bills",
      //   icon: CreditCard,
      // },
      // {
      //   name: "Reports",
      //   href: "/reports",
      //   icon: BarChart3,
      // },
    ],
  },
];

export default function Sidebar({
  isOpen,
  onClose,
  role,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex h-screen w-[248px] flex-col
          border-r border-gray-200 bg-white
          transition-transform duration-300
          lg:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Logo */}
        <div className="flex h-[76px] items-center justify-between border-b border-gray-100 px-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-xl font-bold text-white">
              N
            </div>

            <div>
              <h1 className="text-lg font-bold text-gray-900">
                Novrith
              </h1>

              <p className="text-[10px] font-medium uppercase tracking-wide text-gray-400">
                Business Suite
              </p>
            </div>
          </Link>

          <button
            onClick={onClose}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-4 py-6">
          {navigation.map((section) => {
            const visibleItems = section.items.filter((item) =>
              hasAccess(role, item.key)
            );

            if (visibleItems.length === 0) return null;

            return (
              <div key={section.label}>
                <p className="mb-3 px-2 text-[11px] font-semibold tracking-wider text-gray-400">
                  {section.label}
                </p>

                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;

                    const active =
                      pathname === item.href ||
                      (item.href !== "/dashboard" &&
                        pathname.startsWith(`${item.href}/`));

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={`
                          flex items-center gap-3 rounded-lg
                          px-3 py-3 text-sm font-medium
                          transition-colors
                          ${
                            active
                              ? "bg-indigo-50 text-indigo-600"
                              : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                          }
                        `}
                      >
                        <Icon size={17} strokeWidth={1.8} />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
        {/* Bottom Support */}
        <div className="p-4">
          <div className="rounded-xl bg-indigo-50 p-4">
            <div className="mb-2 flex items-center gap-2">
              <HelpCircle
                size={18}
                className="text-indigo-600"
              />

              <span className="text-sm font-semibold text-gray-900">
                Need a hand?
              </span>
            </div>

            <p className="text-xs leading-5 text-gray-500">
              Contact support for assistance.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}