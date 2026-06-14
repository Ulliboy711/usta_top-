// Data helpers — pure client-side Supabase queries for catalog & profile pages.
import { supabase } from "@/integrations/supabase/client";

export type MasterFilters = {
  categorySlug?: string;
  regionId?: number;
  districtId?: number;
  priceMin?: number;
  priceMax?: number;
  minRating?: number;
  minExperience?: number;
  sort?: "rating" | "experience" | "price_asc" | "price_desc" | "newest";
  search?: string;
};

export async function listCategories() {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listRegions() {
  const { data, error } = await supabase.from("regions").select("*").order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listDistricts(regionId?: number) {
  let q = supabase.from("districts").select("*").order("name_uz");
  if (regionId) q = q.eq("region_id", regionId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function listMasters(filters: MasterFilters = {}) {
  // Step 1: filter master ids by category if needed
  let masterIds: string[] | null = null;
  if (filters.categorySlug) {
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filters.categorySlug)
      .maybeSingle();
    if (cat) {
      const { data: mc } = await supabase
        .from("master_categories")
        .select("master_id")
        .eq("category_id", cat.id);
      masterIds = (mc ?? []).map((r) => r.master_id);
      if (masterIds.length === 0) return [];
    } else {
      return [];
    }
  }

  let q = supabase
    .from("master_profiles")
    .select(
      `id, headline, bio, experience_years, hourly_rate_min, hourly_rate_max, currency,
       is_verified, is_published, rating_avg, rating_count, region_id, district_id,
       profile:profiles!master_profiles_id_fkey ( full_name, avatar_url ),
       region:regions ( name_uz, name_ru, name_en ),
       district:districts ( name_uz, name_ru, name_en ),
       master_categories ( categories ( name_uz, name_ru, name_en ) )`,
    )
    .eq("is_published", true);

  if (masterIds) q = q.in("id", masterIds);
  if (filters.regionId) q = q.eq("region_id", filters.regionId);
  if (filters.districtId) q = q.eq("district_id", filters.districtId);
  if (filters.minRating) q = q.gte("rating_avg", filters.minRating);
  if (filters.minExperience) q = q.gte("experience_years", filters.minExperience);
  if (filters.priceMin) q = q.gte("hourly_rate_min", filters.priceMin);
  if (filters.priceMax) q = q.lte("hourly_rate_max", filters.priceMax);

  switch (filters.sort) {
    case "experience":
      q = q.order("experience_years", { ascending: false });
      break;
    case "price_asc":
      q = q.order("hourly_rate_min", { ascending: true, nullsFirst: false });
      break;
    case "price_desc":
      q = q.order("hourly_rate_max", { ascending: false, nullsFirst: false });
      break;
    case "newest":
      q = q.order("created_at", { ascending: false });
      break;
    case "rating":
    default:
      q = q.order("rating_avg", { ascending: false }).order("rating_count", { ascending: false });
  }
  q = q.limit(60);

  const { data, error } = await q;
  if (error) throw error;

  let rows = (data ?? []).map((r: any) => ({
    id: r.id as string,
    full_name: r.profile?.full_name ?? null,
    avatar_url: r.profile?.avatar_url ?? null,
    headline: r.headline,
    bio: r.bio,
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

  if (filters.search) {
    const s = filters.search.toLowerCase();
    rows = rows.filter(
      (m) =>
        (m.full_name ?? "").toLowerCase().includes(s) ||
        (m.headline ?? "").toLowerCase().includes(s) ||
        (m.bio ?? "").toLowerCase().includes(s) ||
        m.categories.some((c: any) =>
          [c.name_uz, c.name_ru, c.name_en]
            .filter(Boolean)
            .some((n: string) => n.toLowerCase().includes(s)),
        ),
    );
  }

  return rows;
}

export async function getMasterById(id: string) {
  const { data, error } = await supabase
    .from("master_profiles")
    .select(
      `id, headline, bio, experience_years, hourly_rate_min, hourly_rate_max, currency,
       is_verified, is_published, rating_avg, rating_count, region_id, district_id, created_at,
       profile:profiles!master_profiles_id_fkey ( full_name, avatar_url, phone, telegram ),
       region:regions ( id, name_uz, name_ru, name_en ),
       district:districts ( id, name_uz, name_ru, name_en ),
       master_categories ( categories ( id, slug, name_uz, name_ru, name_en, icon ) ),
       portfolio_images ( id, image_url, title, sort_order )`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listReviews(masterId: string) {
  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, comment, created_at, customer_id, customer:profiles!reviews_customer_id_fkey ( full_name, avatar_url )")
    .eq("master_id", masterId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
