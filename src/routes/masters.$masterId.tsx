import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  ArrowLeft,
} from "lucide-react";
import { SiteLayout } from "@/components/layout/site-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n, pickLocalized } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { getMasterById, listReviews } from "@/lib/data/masters";

export const Route = createFileRoute("/masters/$masterId")({
  head: ({ params }) => ({
    meta: [
      { title: `Usta profili — UstaTop` },
      {
        name: "description",
        content: `UstaTop'dagi tasdiqlangan usta profili.`,
      },
      { property: "og:title", content: "Usta profili — UstaTop" },
    ],
  }),
  component: MasterProfilePage,
});

function MasterProfilePage() {
  const { masterId } = Route.useParams();
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();

  const masterQ = useQuery({
    queryKey: ["master", masterId],
    queryFn: () => getMasterById(masterId),
  });
  const reviewsQ = useQuery({
    queryKey: ["reviews", masterId],
    queryFn: () => listReviews(masterId),
  });
  const favoriteQ = useQuery({
    queryKey: ["favorite", masterId, user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase
        .from("favorites")
        .select("master_id")
        .eq("master_id", masterId)
        .eq("customer_id", user.id)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user,
  });

  const toggleFav = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("login_required");
      if (favoriteQ.data) {
        await supabase
          .from("favorites")
          .delete()
          .eq("master_id", masterId)
          .eq("customer_id", user.id);
      } else {
        await supabase.from("favorites").insert({ master_id: masterId, customer_id: user.id });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["favorite", masterId, user?.id] }),
    onError: (e: Error) => {
      if (e.message === "login_required") toast.error(t("auth_login_title"));
      else toast.error(t("error_generic"));
    },
  });

  if (masterQ.isLoading) {
    return (
      <SiteLayout>
        <div className="container-page py-10">
          <div className="h-40 rounded-xl bg-card border border-border animate-pulse" />
        </div>
      </SiteLayout>
    );
  }
  if (!masterQ.data) {
    return (
      <SiteLayout>
        <div className="container-page py-16 text-center">
          <h1 className="text-2xl font-bold">{t("empty_state")}</h1>
          <Button asChild className="mt-4">
            <Link to="/masters">{t("nav_masters")}</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  const m: any = masterQ.data;
  const profile = m.profile ?? {};
  const fullName = profile.full_name ?? "—";
  const initials = fullName.slice(0, 2).toUpperCase();
  const region = m.region ? pickLocalized(m.region, "name", locale) : null;
  const district = m.district ? pickLocalized(m.district, "name", locale) : null;
  const cats = (m.master_categories ?? []).map((x: any) => x.categories).filter(Boolean);
  const portfolio = m.portfolio_images ?? [];

  const fmt = (n: number) => new Intl.NumberFormat("uz-UZ").format(n);
  const rate =
    m.hourly_rate_min && m.hourly_rate_max
      ? `${fmt(m.hourly_rate_min)}–${fmt(m.hourly_rate_max)} ${m.currency}/soat`
      : m.hourly_rate_min
        ? `${fmt(m.hourly_rate_min)}+ ${m.currency}/soat`
        : null;

  return (
    <SiteLayout>
      <div className="container-page py-8">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link to="/masters">
            <ArrowLeft className="h-4 w-4 mr-1" />
            {t("nav_masters")}
          </Link>
        </Button>

        <div className="grid lg:grid-cols-[1fr_320px] gap-8">
          {/* Main */}
          <div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex flex-col sm:flex-row gap-5">
                <Avatar className="h-24 w-24">
                  {profile.avatar_url ? (
                    <AvatarImage src={profile.avatar_url} alt={fullName} />
                  ) : null}
                  <AvatarFallback className="bg-primary-soft text-primary text-xl font-bold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <h1 className="text-2xl font-bold flex items-center gap-2 flex-wrap">
                        {fullName}
                        {m.is_verified && (
                          <Badge className="bg-accent-soft text-accent border-accent/40 gap-1">
                            <CheckCircle2 className="h-3 w-3" /> {t("master_verified")}
                          </Badge>
                        )}
                      </h1>
                      {m.headline && (
                        <p className="text-muted-foreground mt-1">{m.headline}</p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleFav.mutate()}
                      disabled={!user || toggleFav.isPending}
                    >
                      <Heart
                        className={
                          "h-4 w-4 mr-1.5 " + (favoriteQ.data ? "fill-destructive text-destructive" : "")
                        }
                      />
                      {favoriteQ.data ? t("master_saved") : t("master_save")}
                    </Button>
                  </div>

                  <div className="flex items-center flex-wrap gap-4 mt-4 text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="h-4 w-4 fill-warning text-warning" />
                      <span className="font-semibold">
                        {m.rating_avg ? Number(m.rating_avg).toFixed(1) : "—"}
                      </span>
                      <span className="text-muted-foreground">
                        ({m.rating_count} {t("reviews_count")})
                      </span>
                    </span>
                    <span className="text-muted-foreground">
                      {m.experience_years} {t("master_years")} {t("master_experience").toLowerCase()}
                    </span>
                    {(region || district) && (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                        {[district, region].filter(Boolean).join(", ")}
                      </span>
                    )}
                  </div>

                  {cats.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {cats.map((c: any) => (
                        <Badge key={c.id} variant="secondary">
                          {pickLocalized(c, "name", locale)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <Tabs defaultValue="about" className="mt-6">
              <TabsList>
                <TabsTrigger value="about">{t("master_about")}</TabsTrigger>
                <TabsTrigger value="portfolio">
                  {t("master_portfolio")} ({portfolio.length})
                </TabsTrigger>
                <TabsTrigger value="reviews">
                  {t("master_reviews")} ({m.rating_count})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="about" className="mt-4">
                <div className="rounded-xl border border-border bg-card p-6">
                  {m.bio ? (
                    <p className="whitespace-pre-wrap text-foreground/90 leading-relaxed">
                      {m.bio}
                    </p>
                  ) : (
                    <p className="text-muted-foreground">—</p>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="portfolio" className="mt-4">
                {portfolio.length > 0 ? (
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {portfolio
                      .slice()
                      .sort((a: any, b: any) => a.sort_order - b.sort_order)
                      .map((p: any) => (
                        <div
                          key={p.id}
                          className="aspect-square rounded-lg border border-border overflow-hidden bg-surface"
                        >
                          <img
                            src={p.image_url}
                            alt={p.title ?? ""}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed bg-surface p-10 text-center text-muted-foreground">
                    {t("empty_state")}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="reviews" className="mt-4 space-y-4">
                <ReviewSection masterId={masterId} />
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <aside>
            <div className="rounded-2xl border border-border bg-card p-6 sticky top-20 space-y-4">
              {rate && (
                <div>
                  <div className="text-xs text-muted-foreground">{t("master_price")}</div>
                  <div className="text-2xl font-bold mt-0.5">{rate}</div>
                </div>
              )}

              {profile.phone && (
                <Button asChild className="w-full" size="lg">
                  <a href={`tel:${profile.phone}`}>
                    <Phone className="h-4 w-4 mr-2" /> {t("master_contact_phone")}
                  </a>
                </Button>
              )}
              {profile.telegram && (
                <Button asChild variant="outline" className="w-full" size="lg">
                  <a
                    href={`https://t.me/${profile.telegram.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle className="h-4 w-4 mr-2" /> {t("master_contact_telegram")}
                  </a>
                </Button>
              )}
              {!profile.phone && !profile.telegram && (
                <div className="text-sm text-muted-foreground text-center py-2">
                  Aloqa ma'lumotlari ko'rsatilmagan
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </SiteLayout>
  );
}

function ReviewSection({ masterId }: { masterId: string }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const reviewsQ = useQuery({ queryKey: ["reviews", masterId], queryFn: () => listReviews(masterId) });

  const submit = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("login_required");
      const { error } = await supabase.from("reviews").upsert(
        { master_id: masterId, customer_id: user.id, rating, comment: comment || null },
        { onConflict: "master_id,customer_id" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(t("review_submitted"));
      setComment("");
      qc.invalidateQueries({ queryKey: ["reviews", masterId] });
      qc.invalidateQueries({ queryKey: ["master", masterId] });
    },
    onError: (e: Error) => {
      if (e.message === "login_required") toast.error(t("auth_login_title"));
      else toast.error(t("error_generic"));
    },
  });

  const isOwnProfile = user?.id === masterId;

  return (
    <div className="space-y-4">
      {user && !isOwnProfile && (
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="font-semibold mb-3">{t("leave_review")}</div>
          <div className="flex items-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className="p-0.5"
                aria-label={`${n} star`}
              >
                <Star
                  className={
                    "h-6 w-6 " +
                    (n <= rating ? "fill-warning text-warning" : "text-muted-foreground/40")
                  }
                />
              </button>
            ))}
          </div>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("your_comment")}
            rows={3}
          />
          <Button
            className="mt-3"
            onClick={() => submit.mutate()}
            disabled={submit.isPending}
          >
            {t("submit_review")}
          </Button>
        </div>
      )}

      {reviewsQ.isLoading ? (
        <div className="h-24 rounded-xl border border-border bg-card animate-pulse" />
      ) : reviewsQ.data && reviewsQ.data.length > 0 ? (
        reviewsQ.data.map((r: any) => (
          <div key={r.id} className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <Avatar className="h-10 w-10">
                {r.customer?.avatar_url ? (
                  <AvatarImage src={r.customer.avatar_url} />
                ) : null}
                <AvatarFallback>
                  {(r.customer?.full_name ?? "U").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="font-semibold">{r.customer?.full_name ?? "—"}</div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={
                          "h-4 w-4 " +
                          (n <= r.rating ? "fill-warning text-warning" : "text-muted-foreground/30")
                        }
                      />
                    ))}
                  </div>
                </div>
                {r.comment && (
                  <p className="mt-2 text-sm text-foreground/90 whitespace-pre-wrap">{r.comment}</p>
                )}
                <div className="text-xs text-muted-foreground mt-2">
                  {new Date(r.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="rounded-xl border border-dashed bg-surface p-10 text-center text-muted-foreground">
          {t("no_reviews")}
        </div>
      )}
    </div>
  );
}
