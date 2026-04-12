import Link from "next/link";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto grid min-h-[calc(100vh-73px)] max-w-6xl items-center px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <section className="mb-8 lg:mb-0 lg:pr-12">
          <p className="mb-4 inline-flex rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
            {eyebrow}
          </p>
          <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            {subtitle}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/auth/signup" className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">
              Create account
            </Link>
            <Link href="/auth/login" className="rounded-full border border-line bg-white px-5 py-3 text-sm font-semibold text-ink">
              Sign in
            </Link>
          </div>
        </section>
        <section>{children}</section>
      </main>
      <SiteFooter />
    </div>
  );
}
