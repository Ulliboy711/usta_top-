import { Link } from "@tanstack/react-router";
import { CheckCircle2, MapPin, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useI18n, pickLocalized, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type MasterCardData = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  experience_years: number;
  hourly_rate_min: number | null;
  hourly_rate_max: number | null;
  currency: string;
  is_verified: boolean;
  rating_avg: number;
  rating_count: number;
  region?: { name_uz: string; name_ru: string; name_en: string } | null;
  district?: { name_uz: string; name_ru: string; name_en: string } | null;
  categories?: Array<{ name_uz: string; name_ru: string; name_en: string }>;
};

function formatRate(min: number | null, max: number | null, currency: string) {
  const fmt = (n: number) => new Intl.NumberFormat("uz-UZ").format(n);
  if (min && max) return `${fmt(min)}–${fmt(max)} ${currency}`;
  if (min) return `${fmt(min)} ${currency}+`;
  return null;
}

export function MasterCard({ master, locale }: { master: MasterCardData; locale: Locale }) {
  const { t } = useI18n();
  const region = master.region ? pickLocalized(master.region, "name", locale) : null;
  const district = master.district ? pickLocalized(master.district, "name", locale) : null;
  const rate = formatRate(master.hourly_rate_min, master.hourly_rate_max, master.currency);
  const initials = (master.full_name ?? "U").slice(0, 2).toUpperCase();

  return (
    <Link
      to="/masters/$masterId"
      params={{ masterId: master.id }}
      className={cn(
        "group block rounded-xl border border-border bg-card p-5 transition-all",
        "hover:border-primary/30 hover:shadow-[var(--shadow-elevated)]",
      )}
    >
      <div className="flex gap-4">
        <Avatar className="h-14 w-14 shrink-0">
          {master.avatar_url ? <AvatarImage src={master.avatar_url} alt={master.full_name ?? ""} /> : null}
          <AvatarFallback className="bg-primary-soft text-primary font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
              {master.full_name || "—"}
            </h3>
            {master.is_verified && (
              <Badge variant="outline" className="border-accent/40 text-accent bg-accent-soft gap-1 px-1.5 py-0">
                <CheckCircle2 className="h-3 w-3" />
                <span className="text-[10px] font-medium">{t("master_verified")}</span>
              </Badge>
            )}
          </div>
          {master.headline && (
            <p className="text-sm text-muted-foreground truncate mt-0.5">{master.headline}</p>
          )}

          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-warning text-warning" />
              <span className="font-semibold text-foreground">
                {master.rating_avg ? Number(master.rating_avg).toFixed(1) : "—"}
              </span>
              <span>({master.rating_count})</span>
            </span>
            <span>·</span>
            <span>
              {master.experience_years} {t("master_years")}
            </span>
            {(region || district) && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="h-3.5 w-3.5" />
                  {[district, region].filter(Boolean).join(", ")}
                </span>
              </>
            )}
          </div>
        </div>

        {rate && (
          <div className="text-right shrink-0">
            <div className="text-xs text-muted-foreground">{t("master_price")}</div>
            <div className="text-sm font-semibold text-foreground whitespace-nowrap">{rate}</div>
          </div>
        )}
      </div>

      {master.categories && master.categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-4">
          {master.categories.slice(0, 4).map((c, i) => (
            <Badge key={i} variant="secondary" className="font-normal">
              {pickLocalized(c, "name", locale)}
            </Badge>
          ))}
          {master.categories.length > 4 && (
            <Badge variant="secondary" className="font-normal">+{master.categories.length - 4}</Badge>
          )}
        </div>
      )}
    </Link>
  );
}
