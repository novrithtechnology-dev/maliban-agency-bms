import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  children: ReactNode;
}

export default function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7fb] px-4 ">
      {/* Brand */}
      <Link href="/login" className="mb-11 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5055e9] text-xl font-bold text-white">
          N
        </div>

        <div>
          <h1 className="text-lg font-bold leading-5 text-[#171b2d]">
            Novrith
          </h1>
          <p className="text-[9px] font-medium tracking-wide text-gray-500">
            BUSINESS MANAGEMENT SUITE
          </p>
        </div>
      </Link>

      {/* Card */}
      <section className="w-full max-w-[460px] rounded-[20px] border border-[#e4e5e9] bg-white px-8 py-10 shadow-sm sm:px-12">
        {children}
      </section>
    </main>
  );
}