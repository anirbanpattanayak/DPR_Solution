import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-lg font-semibold tracking-tight text-ink">
          DPR Solution
        </Link>
        <nav className="flex items-center gap-4 text-sm text-slate-600">
          <Link href="/auth/login" className="transition hover:text-ink">
            Log in
          </Link>
          <Link
            href="/auth/signup"
            className="rounded-full bg-ink px-4 py-2 font-medium text-white transition hover:opacity-95"
          >
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  );
}
