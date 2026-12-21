"use client";

import { useState } from "react";
import Link from "next/link";
import AuthShell from "./AuthShell";

export default function VerifyOtpForm() {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    setError(
      "OTP verification is not enabled in the current login flow.",
    );
  }

  return (
    <AuthShell>
      <Link
        href="/login"
        className="mb-8 flex h-9 w-9 items-center justify-center rounded-lg bg-gray-50 text-xl text-gray-700"
      >
        ←
      </Link>

      <div className="mb-10">
        <h2 className="text-2xl font-bold text-[#20243a]">
          Verify your identity
        </h2>

        <p className="mt-3 text-sm text-gray-500">
          Enter the 6-digit verification code to continue.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <label className="mb-3 block text-xs font-semibold text-[#25283a]">
          Verification code
        </label>

        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          placeholder="000000"
          className="h-16 w-full rounded-lg border border-gray-200 text-center text-2xl tracking-[15px] outline-none focus:border-[#5055e9]"
        />

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || otp.length !== 6}
          className="mt-7 h-12 w-full rounded-lg bg-[#5055e9] text-sm font-semibold text-white disabled:opacity-60"
        >
          Verify identity
        </button>
      </form>

      <p className="mt-8 text-xs text-gray-400">
        Having trouble? Contact your system administrator.
      </p>
    </AuthShell>
  );
}