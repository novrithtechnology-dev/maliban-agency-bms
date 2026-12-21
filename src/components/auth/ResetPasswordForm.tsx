"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "./AuthShell";

export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!token) {
      setError("Invalid or missing password reset link.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/v1/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          password,
          confirmPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to reset password.");
      }

      setSuccess("Your password has been reset successfully.");

      setTimeout(() => {
        router.replace("/login");
      }, 2000);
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
      <Link
        href="/login"
        className="mb-6 flex h-9 w-9 items-center justify-center rounded-lg bg-gray-50 text-xl text-gray-700"
      >
        ←
      </Link>

      <div className="mb-6">
        {/* <div className="mb-6 flex h-13 w-13 items-center justify-center rounded-2xl bg-[#f0f0ff] text-2xl">
          🔐
        </div> */}

        <h2 className="text-[20px] font-bold text-[#20243a]">
          Create new password
        </h2>

        <p className="mt-2 text-[14px] text-gray-500">
          Choose a strong password to secure your account.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="mb-2 block text-[14px] font-semibold text-[#25283a]">
            New password
          </label>

          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter new password"
            className="h-12 w-full rounded-lg text-gray-400 border border-gray-200 px-4 text-[12px] outline-none focus:border-[#5055e9]"
          />
        </div>

        <div>
          <label className="mb-2 block text-[14px] font-semibold text-[#25283a]">
            Confirm password
          </label>

          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className="h-12 w-full rounded-lg border text-gray-400 border-gray-200 px-4 text-[12px] outline-none focus:border-[#5055e9]"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !token}
          className="h-12 w-full rounded-lg bg-[#5055e9] text-[14px] mt-4 font-semibold text-white hover:bg-[#4146d5] disabled:opacity-60"
        >
          {loading ? "Updating..." : "Reset password"}
        </button>
      </form>
      <p className="mt-10 text-[10px] text-gray-400">
        © 2026 Novrith Technology. All rights reserved.
      </p>
    </AuthShell>
  );
}