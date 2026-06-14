import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useMemo, useState } from "react";
import { SiteLayout } from "@/components/layout/site-layout";
import { MasterCard } from "@/components/master-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n, pickLocalized } from "@/lib/i18n";
import {
  listCategories,
  listDistricts,
  listMasters,
  listRegions,
  type MasterFilters,
} from "@/lib/data/masters";
import { Filter, SlidersHorizontal, X } from "lucide-react";

const searchSchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  region: z.coerce.number().int().optional(),
  district: z.coerce.number().int().optional(),
  priceMin: z.coerce.number().int().optional(),
  priceMax: z.coerce.number().int().optional(),
  minRating: z.coerce.number().optional(),
  minExperience: z.coerce.number().int().optional(),
  sort: z.enum(["rating", "experience", "price_asc", "price_desc", "newest"]).optional(),
});

export const Route = createFileRoute("/masters")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Ustalar katalogi — UstaTop" },
      {
        name: "description",
        content: "Viloyat, tuman, narx va reyting bo'yicha tasdiqlangan ustalarni qidiring.",
      },
      { property: "og:title", content: "Ustalar katalogi — UstaTop" },
      {
        property: "og:description",
        content: "Tasdiqlangan ustalarni qidirish va solishtirish.",
      },
    ],
  }),
  component: MastersPage,
});

function MastersPage() {
  const { t, locale } = useI18n();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filters: MasterFilters = useMemo(
    () => ({
      categorySlug: search.category,
      regionId: search.region,
      districtId: search.district,
      priceMin: search.priceMin,
      priceMax: search.priceMax,
      minRating: search.minRating,
      minExperience: search.minExperience,
      sort: search.sort ?? "rating",
      search: search.q,
    }),
    [search],
  );

  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: listCategories });
  const regionsQ = useQuery({ queryKey: ["regions"], queryFn: listRegions });
  const districtsQ = useQuery({
    queryKey: ["districts", search.region],
    queryFn: () => listDistricts(search.region),
    enabled: !!search.region,
  });
  const mastersQ = useQuery({
    queryKey: ["masters", filters],
    queryFn: () => listMasters(filters),
  });

  const update = (patch: Record<string, unknown>) => {
    navigate({
      search: (prev: Record<string, unknown>) => {
        const next: Record<string, unknown> = { ...prev, ...patch };
        Object.keys(next).forEach((k) => {
          if (next[k] === undefined || next[k] === "" || next[k] === null) delete next[k];
        });
        return next as never;
      },
    });
  };

  const reset = () => navigate({ search: {} as never });

  const FiltersForm = (
    <div className="space-y-5">
      <div>
        <Label className="text-xs">{t("filter_category")}</Label>
        <Select
          value={search.category ?? "all"}
          onValueChange={(v) => update({ category: v === "all" ? undefined : v })}
        >
          <SelectTrigger className="mt-1.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filter_all")}</SelectItem>
            {categoriesQ.data?.map((c) => (
              <SelectItem key={c.id} value={c.slug}>
                {pickLocalized(c, "name", locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs">{t("filter_region")}</Label>
        <Select
          value={search.region ? String(search.region) : "all"}
          onValueChange={(v) =>
            update({ region: v === "all" ? undefined : Number(v), district: undefined })
          }
        >
          <SelectTrigger className="mt-1.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filter_all")}</SelectItem>
            {regionsQ.data?.map((r) => (
              <SelectItem key={r.id} value={String(r.id)}>
                {pickLocalized(r, "name", locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs">{t("filter_district")}</Label>
        <Select
          value={search.district ? String(search.district) : "all"}
          onValueChange={(v) => update({ district: v === "all" ? undefined : Number(v) })}
          disabled={!search.region}
        >
          <SelectTrigger className="mt-1.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filter_all")}</SelectItem>
            {districtsQ.data?.map((d) => (
              <SelectItem key={d.id} value={String(d.id)}>
                {pickLocalized(d, "name", locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs">{t("filter_price")}</Label>
        <div className="flex gap-2 mt-1.5">
          <Input
            type="number"
            placeholder={t("filter_min")}
            defaultValue={search.priceMin ?? ""}
            onBlur={(e) =>
              update({ priceMin: e.target.value ? Number(e.target.value) : undefined })
            }
          />
          <Input
            type="number"
            placeholder={t("filter_max")}
            defaultValue={search.priceMax ?? ""}
            onBlur={(e) =>
              update({ priceMax: e.target.value ? Number(e.target.value) : undefined })
            }
          />
        </div>
      </div>

      <div>
        <Label className="text-xs">{t("filter_rating")}</Label>
        <Select
          value={search.minRating ? String(search.minRating) : "all"}
          onValueChange={(v) => update({ minRating: v === "all" ? undefined : Number(v) })}
        >
          <SelectTrigger className="mt-1.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filter_all")}</SelectItem>
            <SelectItem value="4.5">4.5+ ⭐</SelectItem>
            <SelectItem value="4">4.0+ ⭐</SelectItem>
            <SelectItem value="3">3.0+ ⭐</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="text-xs">{t("filter_experience")}</Label>
        <Select
          value={search.minExperience ? String(search.minExperience) : "all"}
          onValueChange={(v) => update({ minExperience: v === "all" ? undefined : Number(v) })}
        >
          <SelectTrigger className="mt-1.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filter_all")}</SelectItem>
            <SelectItem value="1">1+</SelectItem>
            <SelectItem value="3">3+</SelectItem>
            <SelectItem value="5">5+</SelectItem>
            <SelectItem value="10">10+</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button variant="outline" className="w-full" onClick={reset}>
        <X className="h-4 w-4 mr-2" />
        {t("filter_reset")}
      </Button>
    </div>
  );

  return (
    <SiteLayout>
      <div className="container-page py-8">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{t("nav_masters")}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {mastersQ.data?.length ?? 0} {t("masters_count")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={search.sort ?? "rating"}
              onValueChange={(v) => update({ sort: v })}
            >
              <SelectTrigger className="w-[160px] md:w-[200px]">
                <SlidersHorizontal className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="rating">{t("sort_rating")}</SelectItem>
                <SelectItem value="experience">{t("sort_experience")}</SelectItem>
                <SelectItem value="price_asc">{t("sort_price_asc")}</SelectItem>
                <SelectItem value="price_desc">{t("sort_price_desc")}</SelectItem>
                <SelectItem value="newest">{t("sort_newest")}</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setMobileFiltersOpen((v) => !v)}
            >
              <Filter className="h-4 w-4 mr-2" />
              {t("filter_apply")}
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[280px_1fr] gap-8">
          {/* Sidebar — desktop */}
          <aside className="hidden lg:block">
            <div className="rounded-xl border border-border bg-card p-5 sticky top-20">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <Filter className="h-4 w-4" /> {t("filter_apply")}
              </h2>
              {FiltersForm}
            </div>
          </aside>

          {/* Mobile filters */}
          {mobileFiltersOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-background overflow-y-auto">
              <div className="container-page py-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-lg">{t("filter_apply")}</h2>
                  <Button variant="ghost" size="icon" onClick={() => setMobileFiltersOpen(false)}>
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                {FiltersForm}
                <Button className="w-full mt-6" onClick={() => setMobileFiltersOpen(false)}>
                  {t("filter_apply")}
                </Button>
              </div>
            </div>
          )}

          {/* Results */}
          <div>
            {mastersQ.isLoading ? (
              <div className="grid sm:grid-cols-1 xl:grid-cols-2 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-40 rounded-xl border border-border bg-card animate-pulse" />
                ))}
              </div>
            ) : mastersQ.data && mastersQ.data.length > 0 ? (
              <div className="grid sm:grid-cols-1 xl:grid-cols-2 gap-4">
                {mastersQ.data.map((m) => (
                  <MasterCard key={m.id} master={m} locale={locale} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
                <p className="text-muted-foreground">{t("no_masters")}</p>
                <Button variant="outline" className="mt-4" onClick={reset}>
                  {t("filter_reset")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
