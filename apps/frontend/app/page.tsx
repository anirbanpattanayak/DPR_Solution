import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Card } from "@/components/ui/card";

const features = [
  {
    title: "Secure onboarding",
    body: "Responsive signup and login flows with immediate client-side validation."
  },
  {
    title: "API-first integration",
    body: "Auth forms target your backend through an env-driven base URL."
  },
  {
    title: "Docker-ready build",
    body: "Standalone Next.js output keeps deployment simple and predictable."
  }
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-hero-grid bg-[length:56px_56px] opacity-30" />
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-24">
            <div className="relative z-10">
              <p className="inline-flex rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                DPR Solution SaaS
              </p>
              <h1 className="mt-6 max-w-2xl text-5xl font-semibold tracking-tight text-ink sm:text-6xl">
                Clean authentication for a production-ready monorepo.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
                A focused frontend for signup and login, built to sit neatly in a Dockerized
                deployment and talk to your backend through a single env variable.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800"
                >
                  Get started
                </Link>
                <Link
                  href="/auth/login"
                  className="inline-flex items-center justify-center rounded-full border border-line bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50"
                >
                  Log in
                </Link>
              </div>
            </div>
            <Card className="relative z-10 p-5 sm:p-8">
              <div className="rounded-[24px] bg-slate-950 p-6 text-white shadow-2xl">
                <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Frontend status</p>
                <div className="mt-8 space-y-4">
                  <div className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
                    <span>Landing page</span>
                    <span className="text-emerald-400">Ready</span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
                    <span>Signup flow</span>
                    <span className="text-emerald-400">Ready</span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
                    <span>Login flow</span>
                    <span className="text-emerald-400">Ready</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="grid gap-5 md:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="h-full">
                <h2 className="text-lg font-semibold text-ink">{feature.title}</h2>
                <p className="mt-3 text-sm leading-7 text-slate-600">{feature.body}</p>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
