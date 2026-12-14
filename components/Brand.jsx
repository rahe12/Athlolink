import Link from "next/link";
import Image from "next/image";

export default function Brand({ light = false }) {
  return (
    <Link href="/" className={`flex items-center gap-2 text-xl font-black ${light ? "text-white" : "text-slate-950"}`}>
      <Image src="/logo.jpg" alt="AthloLink logo" width={36} height={36} className="rounded-lg" />
      <span>Athlo<span className="text-[#22c55e]">Link</span></span>
    </Link>
  );
}
