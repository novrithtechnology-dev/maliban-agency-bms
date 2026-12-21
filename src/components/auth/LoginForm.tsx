"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "./AuthShell";

export default function LoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
          rememberMe,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Invalid email or password.");
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <div className="mb-6">
        <h2 className="text-[20px] font-semibold text-[#20243a]">
          Welcome back
        </h2>

        <p className="mt-2 text-[14px] text-gray-500">
          Sign in to continue to your business workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="mb-2 block text-[14px] font-semibold text-[#25283a]">
            Email address
          </label>

          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="h-12 w-full rounded-lg text-gray-500 border border-gray-200 px-4 text-[12px] outline-none transition focus:border-[#5055e9] focus:ring-2 focus:ring-[#5055e9]/10"
          />
        </div>

        <div>
          <label className="mb-2 block text-[14px] font-semibold text-[#25283a]">
            Password
          </label>

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-12 w-full rounded-lg text-gray-500 border border-gray-200 px-4 pr-16 text-[12px] outline-none transition focus:border-[#5055e9] focus:ring-2 focus:ring-[#5055e9]/10"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#5055e9]"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-gray-500">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 accent-[#5055e9]"
            />
            Remember me
          </label>

          <Link
            href="/forgot-password"
            className="text-[12px] font-semibold text-[#5055e9] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-lg bg-[#5055e9] text-[14px] font-semibold text-white transition hover:bg-[#4146d5] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Continue securely"}
        </button>
      </form>

      {/* <div className="mt-8 flex items-center gap-3 text-xs text-gray-400">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f0f0ff] text-[#5055e9]">
          ✓
        </span>

        Secure authentication protects your account.
      </div> */}

      <p className="mt-10 text-[10px] text-gray-400">
        © 2026 Novrith Technology. All rights reserved.
      </p>
    </AuthShell>
  );
}