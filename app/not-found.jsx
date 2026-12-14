import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#060D06] text-white flex flex-col items-center justify-center p-4 text-center">
      <h2 className="text-4xl font-black text-[#1DB954] mb-3">404</h2>
      <p className="text-lg text-white/70 mb-6">Page Not Found</p>
      <Link
        href="/"
        className="rounded-full bg-[#1DB954] px-6 py-3 text-xs font-black uppercase tracking-wider text-black hover:bg-[#17a34a] transition-all"
      >
        Return Home
      </Link>
    </div>
  );
}
