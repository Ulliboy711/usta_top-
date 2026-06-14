import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Search as SearchIcon,
  ShieldCheck,
  CircleDollarSign,
  Star,
  MapPin,
} from "lucide-react";
import { useState } from "react";
import { SiteLayout } from "@/components/layout/site-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MasterCard } from "@/components/master-card";
import { useI18n, pickLocalized } from "@/lib/i18n";
import { listCategories, listMasters } from "@/lib/data/masters";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "UstaTop — Ishonchli ustani bir zumda toping" },
      {
        name: "description",
        content:
          "O'zbekistondagi tasdiqlangan ustalar bilan ishonchli xizmatlar marketplace. Santexnik, elektrik, dasturchi, dizayner va boshqalar.",
      },
      { property: "og:title", content: "UstaTop — Ishonchli ustani bir zumda toping" },
      {
        property: "og:description",
        content:
          "14 viloyat va 190+ tumandagi minglab tasdiqlangan ustalar bir platformada.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: listCategories });
  const topMastersQ = useQuery({
    queryKey: ["masters", "top"],
    queryFn: () => listMasters({ sort: "rating" }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ to: "/masters", search: { q: q || undefined } });
  };

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="bg-gradient-to-b from-primary-soft/60 via-background to-background border-b border-border">
        <div className="container-page py-16 md:py-24">
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-block text-xs font-semibold tracking-wide uppercase text-primary bg-primary-soft px-3 py-1.5 rounded-full">
              UstaTop · O'zbekiston #1 marketplace
            </span>
            <h1 className="mt-5 text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground">
              {t("tagline")}
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto">
              {t("hero_sub")}
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto bg-card border border-border rounded-2xl p-2 shadow-[var(--shadow-elevated)]"
            >
              <div className="flex-1 flex items-center gap-2 px-3">
                <SearchIcon className="h-5 w-5 text-muted-foreground shrink-0" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("search_placeholder")}
                  className="border-0 shadow-none focus-visible:ring-0 px-0 h-11 text-base"
                />
              </div>
              <Button type="submit" size="lg" className="h-11 px-6">
                {t("search_button")}
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
              {categoriesQ.data?.slice(0, 6).map((c) => (
                <Link
                  key={c.id}
                  to="/masters"
                  search={{ category: c.slug }}
                  className="px-3 py-1.5 rounded-full bg-card border border-border hover:border-primary/40 hover:bg-primary-soft/40 transition-colors text-muted-foreground hover:text-foreground"
                >
                  {pickLocalized(c, "name", locale)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-page py-14">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold">{t("popular_categories")}</h2>
            <p className="text-muted-foreground mt-1">
              {t("hero_sub").split(".")[0]}
            </p>
          </div>
          <Link
            to="/categories"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {t("view_all")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {categoriesQ.data?.slice(0, 10).map((c) => (
            <Link
              key={c.id}
              to="/masters"
              search={{ category: c.slug }}
              className="group rounded-xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-[var(--shadow-card)] transition-all"
            >
              <div className="h-10 w-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <CategoryIcon name={c.icon} />
              </div>
              <div className="font-semibold text-sm">{pickLocalized(c, "name", locale)}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-surface border-y border-border">
        <div className="container-page py-14">
          <h2 className="text-2xl md:text-3xl font-bold text-center">{t("how_it_works")}</h2>
          <div className="mt-10 grid md:grid-cols-3 gap-6">
            {[
              { i: 1, title: t("step1_title"), desc: t("step1_desc") },
              { i: 2, title: t("step2_title"), desc: t("step2_desc") },
              { i: 3, title: t("step3_title"), desc: t("step3_desc") },
            ].map((s) => (
              <div key={s.i} className="bg-card rounded-xl border border-border p-6">
                <div className="h-9 w-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  {s.i}
                </div>
                <h3 className="mt-4 font-semibold text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TOP MASTERS */}
      <section className="container-page py-14">
        <div className="flex items-end justify-between mb-8">
          <h2 className="text-2xl md:text-3xl font-bold">{t("top_masters")}</h2>
          <Link
            to="/masters"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {t("view_all")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {topMastersQ.isLoading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : topMastersQ.data && topMastersQ.data.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {topMastersQ.data.slice(0, 6).map((m) => (
              <MasterCard key={m.id} master={m} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
            <p className="text-muted-foreground">
              Hozircha ustalar yo'q. Birinchi bo'lib qo'shiling!
            </p>
            <Button asChild className="mt-4">
              <Link to="/become-master">{t("nav_become_master")}</Link>
            </Button>
          </div>
        )}
      </section>

      {/* WHY US */}
      <section className="bg-surface border-t border-border">
        <div className="container-page py-14">
          <h2 className="text-2xl md:text-3xl font-bold text-center">{t("why_us")}</h2>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: ShieldCheck, title: t("why1_title"), desc: t("why1_desc") },
              { icon: CircleDollarSign, title: t("why2_title"), desc: t("why2_desc") },
              { icon: Star, title: t("why3_title"), desc: t("why3_desc") },
              { icon: MapPin, title: t("why4_title"), desc: t("why4_desc") },
            ].map((it) => (
              <div key={it.title} className="bg-card border border-border rounded-xl p-5">
                <div className="h-10 w-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                  <it.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{it.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{it.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-16">
        <div className="rounded-2xl bg-primary text-primary-foreground p-8 md:p-12 text-center">
          <h2 className="text-2xl md:text-3xl font-bold">{t("nav_become_master")}</h2>
          <p className="mt-3 opacity-90 max-w-xl mx-auto">
            Profilingizni yarating va minglab mijozlarga ko'rinadigan bo'ling.
          </p>
          <Button asChild size="lg" variant="secondary" className="mt-6">
            <Link to="/become-master">{t("bm_submit")}</Link>
          </Button>
        </div>
      </section>
    </SiteLayout>
  );
}

function CategoryIcon({ name }: { name: string | null }) {
  // Tiny mapping to lucide; fallback to a dot.
  // Keeping bundle small — full mapping handled per-page where needed.
  return <span className="text-current font-bold">{(name ?? "•").charAt(0).toUpperCase()}</span>;
}
