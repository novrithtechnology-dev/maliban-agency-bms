"use client";

import { useState } from "react";
import Link from "next/link";
import AuthShell from "./AuthShell";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to process request.");
      }

      setMessage(
        result.message ||
          "If an account exists, a password reset link will be sent.",
      );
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
        className="mb-8 p-4 flex h-9 w-9 items-center justify-center rounded-lg bg-gray-50 text-xl text-gray-700 hover:bg-gray-100"
      >
        ←
      </Link>

      <div className="mb-6">
        <h2 className="text-[20px] font-bold text-[#20243a]">
          Forgot your password?
        </h2>

        <p className="mt-3 text-[14px] text-gray-500">
          Enter the email address linked to your account. We'll send you a
          secure password reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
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
            placeholder="Enter your registered email address"
            className="h-12 w-full t rounded-lg border text-gray-500 border-gray-200 px-4 text-[12px] outline-none focus:border-[#5055e9] focus:ring-2 focus:ring-[#5055e9]/10"
          />
        </div>

        {message && (
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full rounded-lg bg-[#5055e9] text-[14px] font-semibold text-white hover:bg-[#4146d5] disabled:opacity-60"
        >
          {loading ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <Link
        href="/login"
        className="mt-7 inline-block text-[12px] font-medium text-[#5055e9] hover:underline"
      >
        ← Back to sign in
      </Link>

      <p className="mt-10 text-[10px] text-gray-400">
        If you no longer have access to your email, contact your administrator.
      </p>
    </AuthShell>
  );
}