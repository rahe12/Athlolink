"use client";

import { useEffect } from "react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#060D06] text-white flex flex-col items-center justify-center p-4 text-center">
      <h2 className="text-2xl font-black text-[#1DB954] mb-3">Something went wrong</h2>
      <p className="text-sm text-white/70 mb-6 max-w-md">{error?.message || "An unexpected error occurred."}</p>
      <button
        onClick={() => reset()}
        className="rounded-full bg-[#1DB954] px-6 py-3 text-xs font-black uppercase tracking-wider text-black hover:bg-[#17a34a] transition-all"
      >
        Try again
      </button>
    </div>
  );
}
