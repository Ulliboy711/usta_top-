import { Link } from "@tanstack/react-router";
import { Hammer } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-border bg-surface mt-16">
      <div className="container-page py-10 grid gap-8 md:grid-cols-4">
        <div className="space-y-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Hammer className="h-4 w-4" />
            </span>
            <span className="font-semibold">UstaTop</span>
          </Link>
          <p className="text-sm text-muted-foreground max-w-xs">{t("tagline")}</p>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">{t("footer_about")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/categories" className="hover:text-foreground">{t("nav_categories")}</Link></li>
            <li><Link to="/masters" className="hover:text-foreground">{t("nav_masters")}</Link></li>
            <li><Link to="/become-master" className="hover:text-foreground">{t("nav_become_master")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">{t("footer_contact")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>support@ustatop.uz</li>
            <li>+998 (71) 200-00-00</li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">Legal</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><span className="hover:text-foreground cursor-pointer">{t("footer_terms")}</span></li>
            <li><span className="hover:text-foreground cursor-pointer">{t("footer_privacy")}</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-page py-4 text-xs text-muted-foreground text-center">
          © {new Date().getFullYear()} UstaTop. {t("footer_rights")}.
        </div>
      </div>
    </footer>
  );
}
