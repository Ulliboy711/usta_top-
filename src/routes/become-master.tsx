import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { SiteLayout } from "@/components/layout/site-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n, pickLocalized } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import { listCategories, listDistricts, listRegions } from "@/lib/data/masters";

export const Route = createFileRoute("/become-master")({
  head: () => ({ meta: [{ title: "Usta bo'ling — UstaTop" }] }),
  component: BecomeMasterPage,
});

function BecomeMasterPage() {
  const { t, locale } = useI18n();
  const { user, loading, roles, refreshRoles } = useAuth();
  const navigate = useNavigate();

  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [experience, setExperience] = useState<number>(1);
  const [priceMin, setPriceMin] = useState<string>("");
  const [priceMax, setPriceMax] = useState<string>("");
  const [regionId, setRegionId] = useState<number | undefined>();
  const [districtId, setDistrictId] = useState<number | undefined>();
  const [selectedCats, setSelectedCats] = useState<Set<number>>(new Set());
  const [selectedDistricts, setSelectedDistricts] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user)
      navigate({ to: "/auth", search: { mode: "signup", redirect: "/become-master" } });
  }, [loading, user, navigate]);

  const existingQ = useQuery({
    queryKey: ["my-master-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("master_profiles")
        .select("*, master_categories(category_id), master_districts(district_id)")
        .eq("id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (existingQ.data) {
      const d: any = existingQ.data;
      setHeadline(d.headline ?? "");
      setBio(d.bio ?? "");
      setExperience(d.experience_years ?? 1);
      setPriceMin(d.hourly_rate_min?.toString() ?? "");
      setPriceMax(d.hourly_rate_max?.toString() ?? "");
      setRegionId(d.region_id ?? undefined);
      setDistrictId(d.district_id ?? undefined);
      setSelectedCats(new Set((d.master_categories ?? []).map((x: any) => x.category_id)));
      setSelectedDistricts(new Set((d.master_districts ?? []).map((x: any) => x.district_id)));
    }
  }, [existingQ.data]);

  const categoriesQ = useQuery({ queryKey: ["categories"], queryFn: listCategories });
  const regionsQ = useQuery({ queryKey: ["regions"], queryFn: listRegions });
  const districtsQ = useQuery({
    queryKey: ["districts", regionId],
    queryFn: () => listDistricts(regionId),
    enabled: !!regionId,
  });

  const toggleSet = (set: Set<number>, value: number) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      // 1. Grant master role
      const { error: roleErr } = await supabase
        .from("user_roles")
        .upsert({ user_id: user.id, role: "master" }, { onConflict: "user_id,role" });
      if (roleErr) throw roleErr;
      await refreshRoles();

      // 2. Upsert master profile
      const { error } = await supabase.from("master_profiles").upsert({
        id: user.id,
        headline: headline || null,
        bio: bio || null,
        experience_years: experience,
        hourly_rate_min: priceMin ? Number(priceMin) : null,
        hourly_rate_max: priceMax ? Number(priceMax) : null,
        region_id: regionId ?? null,
        district_id: districtId ?? null,
        is_published: true,
      });
      if (error) throw error;

      // 3. Sync categories
      await supabase.from("master_categories").delete().eq("master_id", user.id);
      if (selectedCats.size > 0) {
        await supabase.from("master_categories").insert(
          Array.from(selectedCats).map((category_id) => ({
            master_id: user.id,
            category_id,
          })),
        );
      }

      // 4. Sync districts
      await supabase.from("master_districts").delete().eq("master_id", user.id);
      if (selectedDistricts.size > 0) {
        await supabase.from("master_districts").insert(
          Array.from(selectedDistricts).map((district_id) => ({
            master_id: user.id,
            district_id,
          })),
        );
      }

      toast.success(t("bm_success"));
      navigate({ to: "/masters/$masterId", params: { masterId: user.id } });
    } catch (e: any) {
      toast.error(e.message ?? t("error_generic"));
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <SiteLayout>
      <div className="container-page py-10 max-w-3xl">
        <h1 className="text-3xl font-bold">{t("become_master_title")}</h1>
        <p className="text-muted-foreground mt-2">{t("become_master_intro")}</p>

        {roles.includes("master") && (
          <div className="mt-4 p-4 rounded-lg bg-accent-soft text-accent-foreground/90 text-sm border border-accent/30">
            ✓ {t("bm_already")} —{" "}
            <Link
              to="/masters/$masterId"
              params={{ masterId: user.id }}
              className="underline font-semibold"
            >
              {t("master_about")}
            </Link>
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-6">
          <section className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div>
              <Label>{t("bm_headline")}</Label>
              <Input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1.5"
                placeholder={t("bm_headline")}
              />
            </div>
            <div>
              <Label>{t("bm_bio")}</Label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
                className="mt-1.5"
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <Label>{t("bm_experience")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={experience}
                  onChange={(e) => setExperience(Number(e.target.value))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>{t("bm_price_min")}</Label>
                <Input
                  type="number"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>{t("bm_price_max")}</Label>
                <Input
                  type="number"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  className="mt-1.5"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="font-semibold">{t("master_region")}</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>{t("filter_region")}</Label>
                <Select
                  value={regionId ? String(regionId) : ""}
                  onValueChange={(v) => {
                    setRegionId(Number(v));
                    setDistrictId(undefined);
                  }}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="..." />
                  </SelectTrigger>
                  <SelectContent>
                    {regionsQ.data?.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        {pickLocalized(r, "name", locale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("filter_district")}</Label>
                <Select
                  value={districtId ? String(districtId) : ""}
                  onValueChange={(v) => setDistrictId(Number(v))}
                  disabled={!regionId}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="..." />
                  </SelectTrigger>
                  <SelectContent>
                    {districtsQ.data?.map((d) => (
                      <SelectItem key={d.id} value={String(d.id)}>
                        {pickLocalized(d, "name", locale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {districtsQ.data && districtsQ.data.length > 0 && (
              <div>
                <Label>{t("bm_districts")}</Label>
                <div className="mt-2 flex flex-wrap gap-2 max-h-60 overflow-y-auto rounded-lg border border-border p-3">
                  {districtsQ.data.map((d) => {
                    const checked = selectedDistricts.has(d.id);
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => setSelectedDistricts(toggleSet(selectedDistricts, d.id))}
                        className={
                          "px-3 py-1 rounded-full border text-sm transition-colors " +
                          (checked
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-surface border-border hover:border-primary/40")
                        }
                      >
                        {pickLocalized(d, "name", locale)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-6">
            <Label className="text-base font-semibold">{t("bm_categories")}</Label>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categoriesQ.data?.map((c) => {
                const checked = selectedCats.has(c.id);
                return (
                  <label
                    key={c.id}
                    className={
                      "flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors " +
                      (checked
                        ? "bg-primary-soft border-primary/40"
                        : "bg-surface border-border hover:border-primary/30")
                    }
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => setSelectedCats(toggleSet(selectedCats, c.id))}
                    />
                    <span className="text-sm">{pickLocalized(c, "name", locale)}</span>
                  </label>
                );
              })}
            </div>
          </section>

          <Button type="submit" size="lg" disabled={saving}>
            {saving ? t("loading") : t("bm_submit")}
          </Button>
        </form>
      </div>
    </SiteLayout>
  );
}
