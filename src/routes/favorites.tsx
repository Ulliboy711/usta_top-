import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteLayout } from "@/components/layout/site-layout";
import { Button } from "@/components/ui/button";
import { MasterCard } from "@/components/master-card";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/favorites")({
  head: () => ({ meta: [{ title: "Sevimlilar — UstaTop" }] }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { t, locale } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user)
      navigate({ to: "/auth", search: { mode: "login", redirect: "/favorites" } });
  }, [loading, user, navigate]);

  const favsQ = useQuery({
    queryKey: ["my-favorites", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("favorites")
        .select(
          `master_id,
           master:master_profiles!favorites_master_id_fkey (
             id, headline, experience_years, hourly_rate_min, hourly_rate_max, currency,
             is_verified, rating_avg, rating_count,
             profile:profiles!master_profiles_id_fkey ( full_name, avatar_url ),
             region:regions ( name_uz, name_ru, name_en ),
             district:districts ( name_uz, name_ru, name_en ),
             master_categories ( categories ( name_uz, name_ru, name_en ) )
           )`,
        )
        .eq("customer_id", user.id);
      return (data ?? [])
        .map((row: any) => row.master)
        .filter(Boolean)
        .map((r: any) => ({
          id: r.id,
          full_name: r.profile?.full_name ?? null,
          avatar_url: r.profile?.avatar_url ?? null,
          headline: r.headline,
          bio: null,
          experience_years: r.experience_years,
          hourly_rate_min: r.hourly_rate_min,
          hourly_rate_max: r.hourly_rate_max,
          currency: r.currency,
          is_verified: r.is_verified,
          rating_avg: Number(r.rating_avg ?? 0),
          rating_count: r.rating_count,
          region: r.region,
          district: r.district,
          categories: (r.master_categories ?? [])
            .map((mc: any) => mc.categories)
            .filter(Boolean),
        }));
    },
    enabled: !!user,
  });

  if (!user) return null;

  return (
    <SiteLayout>
      <div className="container-page py-10">
        <h1 className="text-3xl font-bold">{t("nav_favorites")}</h1>
        {favsQ.isLoading ? (
          <div className="mt-6 h-32 rounded-xl border border-border bg-card animate-pulse" />
        ) : favsQ.data && favsQ.data.length > 0 ? (
          <div className="mt-6 grid md:grid-cols-2 gap-4">
            {favsQ.data.map((m) => (
              <MasterCard key={m.id} master={m} locale={locale} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-border bg-surface p-12 text-center">
            <p className="text-muted-foreground">{t("empty_state")}</p>
            <Button asChild className="mt-4">
              <Link to="/masters">{t("nav_masters")}</Link>
            </Button>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
