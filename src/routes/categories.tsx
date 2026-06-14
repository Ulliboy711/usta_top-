import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { SiteLayout } from "@/components/layout/site-layout";
import { useI18n, pickLocalized } from "@/lib/i18n";
import { listCategories } from "@/lib/data/masters";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "Kategoriyalar — UstaTop" },
      { name: "description", content: "UstaTop'dagi barcha xizmat kategoriyalari ro'yxati." },
      { property: "og:title", content: "Kategoriyalar — UstaTop" },
      { property: "og:description", content: "Barcha xizmat kategoriyalari." },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { t, locale } = useI18n();
  const { data, isLoading } = useQuery({ queryKey: ["categories"], queryFn: listCategories });

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl md:text-4xl font-bold">{t("nav_categories")}</h1>
        <p className="text-muted-foreground mt-2">{t("popular_categories")}</p>

        {isLoading ? (
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {data?.map((c) => (
              <Link
                key={c.id}
                to="/masters"
                search={{ category: c.slug }}
                className="group rounded-xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-[var(--shadow-card)] transition-all flex items-start justify-between gap-3"
              >
                <div>
                  <div className="font-semibold">{pickLocalized(c, "name", locale)}</div>
                  <div className="text-xs text-muted-foreground mt-1">/{c.slug}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
