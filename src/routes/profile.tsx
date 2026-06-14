import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { SiteLayout } from "@/components/layout/site-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profil — UstaTop" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [telegram, setTelegram] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth", search: { mode: "login", redirect: "/profile" } });
  }, [loading, user, navigate]);

  const profileQ = useQuery({
    queryKey: ["my-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (profileQ.data) {
      setFullName(profileQ.data.full_name ?? "");
      setPhone(profileQ.data.phone ?? "");
      setTelegram(profileQ.data.telegram ?? "");
      setAvatarUrl(profileQ.data.avatar_url ?? "");
    }
  }, [profileQ.data]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, full_name: fullName, phone, telegram, avatar_url: avatarUrl });
      if (error) throw error;
      toast.success(t("profile_saved"));
    } catch (e: any) {
      toast.error(e.message ?? t("error_generic"));
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <SiteLayout>
      <div className="container-page py-10 max-w-2xl">
        <h1 className="text-3xl font-bold">{t("profile_title")}</h1>
        <form onSubmit={save} className="mt-6 rounded-xl border border-border bg-card p-6 space-y-4">
          <div>
            <Label>{t("auth_email")}</Label>
            <Input value={user.email ?? ""} disabled className="mt-1.5" />
          </div>
          <div>
            <Label>{t("auth_full_name")}</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label>{t("auth_phone")}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 ..." className="mt-1.5" />
          </div>
          <div>
            <Label>Telegram</Label>
            <Input value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="@username" className="mt-1.5" />
          </div>
          <div>
            <Label>Avatar URL</Label>
            <Input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." className="mt-1.5" />
          </div>
          <Button type="submit" disabled={saving}>{saving ? t("loading") : t("profile_save")}</Button>
        </form>
      </div>
    </SiteLayout>
  );
}
