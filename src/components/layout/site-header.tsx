import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { Hammer, Heart, LogOut, Menu, User as UserIcon, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth-context";
import { useI18n, type Locale } from "@/lib/i18n";

const LANG_LABEL: Record<Locale, string> = { uz: "O'z", ru: "Ру", en: "EN" };

export function SiteHeader() {
  const { t, locale, setLocale } = useI18n();
  const { user, signOut, roles } = useAuth();
  const router = useRouter();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    router.invalidate();
    navigate({ to: "/" });
  };

  const navLinks = (
    <>
      <Link
        to="/categories"
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        activeProps={{ className: "text-foreground" }}
        onClick={() => setMobileOpen(false)}
      >
        {t("nav_categories")}
      </Link>
      <Link
        to="/masters"
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        activeProps={{ className: "text-foreground" }}
        onClick={() => setMobileOpen(false)}
      >
        {t("nav_masters")}
      </Link>
      <Link
        to="/become-master"
        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        activeProps={{ className: "text-foreground" }}
        onClick={() => setMobileOpen(false)}
      >
        {t("nav_become_master")}
      </Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Hammer className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">UstaTop</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">{navLinks}</nav>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="px-2 text-xs font-semibold">
                {LANG_LABEL[locale]}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(["uz", "ru", "en"] as Locale[]).map((l) => (
                <DropdownMenuItem key={l} onClick={() => setLocale(l)}>
                  {LANG_LABEL[l]} — {l === "uz" ? "O'zbekcha" : l === "ru" ? "Русский" : "English"}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2">
                  <UserIcon className="h-4 w-4" />
                  <span className="hidden sm:inline max-w-[120px] truncate">
                    {user.email}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-xs text-muted-foreground truncate">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile">{t("nav_profile")}</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/favorites">
                    <Heart className="h-4 w-4 mr-2" />
                    {t("nav_favorites")}
                  </Link>
                </DropdownMenuItem>
                {!roles.includes("master") && (
                  <DropdownMenuItem asChild>
                    <Link to="/become-master">{t("nav_become_master")}</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4 mr-2" />
                  {t("nav_logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/auth" search={{ mode: "login" }}>{t("nav_login")}</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>{t("nav_signup")}</Link>
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background">
          <nav className="container-page flex flex-col gap-3 py-4">{navLinks}</nav>
        </div>
      )}
    </header>
  );
}
