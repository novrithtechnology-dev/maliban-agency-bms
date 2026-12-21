"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Menu,
  ChevronDown,
  User,
  Settings,
  LogOut,
} from "lucide-react";

interface TopbarProps {
  onMenuClick: () => void;
  user: {
    id: string;
    username: string;
    email: string | null;
    fullName: string;
    role: string;
    sessionId: string;
  };
}

export default function Topbar({
  onMenuClick,
  user,
}: TopbarProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();

  const initials = user.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name[0])
    .join("")
    .toUpperCase();

  const roleLabel = user.role
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);

      const response = await fetch("/api/v1/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Logout failed.");
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setIsLoggingOut(false);
      setProfileOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-gray-200 bg-white px-5 lg:px-8">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div className="hidden items-center gap-2 text-sm sm:flex">
          <span className="text-gray-400">Workspace</span>
          <span className="text-gray-300">/</span>
          <span className="font-medium text-gray-700">
            Overview
          </span>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="hidden items-center gap-2 rounded-lg bg-gray-50 px-3 py-2.5 md:flex">
          <Search size={16} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search anything..."
            className="w-36 bg-transparent text-sm outline-none placeholder:text-gray-400 lg:w-48"
          />
        </div>

        {/* Notifications */}
        <button
          className="relative rounded-lg p-2.5 text-gray-500 hover:bg-gray-100"
          aria-label="Notifications"
        >
          <Bell size={19} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-600" />
        </button>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-gray-50"
            aria-expanded={profileOpen}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
              {initials}
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-gray-900">
                {user.fullName}
              </p>

              <p className="mt-1 text-[11px] text-gray-500">
                {roleLabel}
              </p>
            </div>

            <ChevronDown
              size={15}
              className="hidden text-gray-400 sm:block"
            />
          </button>

          {profileOpen && (
            <>
              <button
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setProfileOpen(false)}
                aria-label="Close profile menu"
              />

              <div className="absolute right-0 top-14 z-50 w-56 rounded-xl border border-gray-100 bg-white p-2 shadow-lg">
                <div className="border-b border-gray-100 px-3 py-2">
                  <p className="text-sm font-semibold text-gray-900">
                    {user.fullName}
                  </p>
                  <p className="mt-1 truncate text-xs text-gray-500">
                    {user.email || user.username}
                  </p>
                </div>

                <button
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                >
                  <User size={16} />
                  My Profile
                </button>

                <button
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                >
                  <Settings size={16} />
                  Settings
                </button>

                <div className="my-1 border-t border-gray-100" />

                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <LogOut size={16} />
                  {isLoggingOut ? "Logging out..." : "Logout"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}