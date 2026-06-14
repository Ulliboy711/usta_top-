
-- =========================================================
-- ENUM: roles
-- =========================================================
CREATE TYPE public.app_role AS ENUM ('customer', 'master', 'admin');

-- =========================================================
-- profiles
-- =========================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  telegram TEXT,
  avatar_url TEXT,
  language TEXT NOT NULL DEFAULT 'uz',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_public_read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_self_insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- =========================================================
-- user_roles + has_role
-- =========================================================
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_roles_self_read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "user_roles_admin_all" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Default customer role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at helper
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- regions / districts (public reference data)
-- =========================================================
CREATE TABLE public.regions (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);
GRANT SELECT ON public.regions TO anon, authenticated;
GRANT ALL ON public.regions TO service_role;
ALTER TABLE public.regions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "regions_public_read" ON public.regions FOR SELECT USING (true);
CREATE POLICY "regions_admin_write" ON public.regions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.districts (
  id SERIAL PRIMARY KEY,
  region_id INT NOT NULL REFERENCES public.regions(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  UNIQUE (region_id, slug)
);
CREATE INDEX districts_region_idx ON public.districts(region_id);
GRANT SELECT ON public.districts TO anon, authenticated;
GRANT ALL ON public.districts TO service_role;
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "districts_public_read" ON public.districts FOR SELECT USING (true);
CREATE POLICY "districts_admin_write" ON public.districts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- =========================================================
-- categories
-- =========================================================
CREATE TABLE public.categories (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_uz TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_uz TEXT,
  description_ru TEXT,
  description_en TEXT,
  icon TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT USING (true);
CREATE POLICY "categories_admin_write" ON public.categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- =========================================================
-- master_profiles
-- =========================================================
CREATE TABLE public.master_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  headline TEXT,
  bio TEXT,
  experience_years INT NOT NULL DEFAULT 0,
  hourly_rate_min INT,
  hourly_rate_max INT,
  currency TEXT NOT NULL DEFAULT 'UZS',
  region_id INT REFERENCES public.regions(id) ON DELETE SET NULL,
  district_id INT REFERENCES public.districts(id) ON DELETE SET NULL,
  phone_visible BOOLEAN NOT NULL DEFAULT true,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0,
  rating_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX master_profiles_region_idx ON public.master_profiles(region_id);
CREATE INDEX master_profiles_district_idx ON public.master_profiles(district_id);
CREATE INDEX master_profiles_rating_idx ON public.master_profiles(rating_avg DESC);
GRANT SELECT ON public.master_profiles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.master_profiles TO authenticated;
GRANT ALL ON public.master_profiles TO service_role;
ALTER TABLE public.master_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "master_profiles_public_read" ON public.master_profiles FOR SELECT USING (is_published = true OR auth.uid() = id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "master_profiles_self_insert" ON public.master_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id AND public.has_role(auth.uid(),'master'));
CREATE POLICY "master_profiles_self_update" ON public.master_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "master_profiles_admin_all" ON public.master_profiles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER master_profiles_touch BEFORE UPDATE ON public.master_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- master_categories
-- =========================================================
CREATE TABLE public.master_categories (
  master_id UUID NOT NULL REFERENCES public.master_profiles(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  PRIMARY KEY (master_id, category_id)
);
CREATE INDEX master_categories_category_idx ON public.master_categories(category_id);
GRANT SELECT ON public.master_categories TO anon, authenticated;
GRANT INSERT, DELETE ON public.master_categories TO authenticated;
GRANT ALL ON public.master_categories TO service_role;
ALTER TABLE public.master_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "master_categories_public_read" ON public.master_categories FOR SELECT USING (true);
CREATE POLICY "master_categories_self_write" ON public.master_categories FOR ALL TO authenticated
  USING (auth.uid() = master_id OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (auth.uid() = master_id OR public.has_role(auth.uid(),'admin'));

-- =========================================================
-- master_districts (areas served)
-- =========================================================
CREATE TABLE public.master_districts (
  master_id UUID NOT NULL REFERENCES public.master_profiles(id) ON DELETE CASCADE,
  district_id INT NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  PRIMARY KEY (master_id, district_id)
);
CREATE INDEX master_districts_district_idx ON public.master_districts(district_id);
GRANT SELECT ON public.master_districts TO anon, authenticated;
GRANT INSERT, DELETE ON public.master_districts TO authenticated;
GRANT ALL ON public.master_districts TO service_role;
ALTER TABLE public.master_districts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "master_districts_public_read" ON public.master_districts FOR SELECT USING (true);
CREATE POLICY "master_districts_self_write" ON public.master_districts FOR ALL TO authenticated
  USING (auth.uid() = master_id OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (auth.uid() = master_id OR public.has_role(auth.uid(),'admin'));

-- =========================================================
-- portfolio_images
-- =========================================================
CREATE TABLE public.portfolio_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  master_id UUID NOT NULL REFERENCES public.master_profiles(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  title TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX portfolio_master_idx ON public.portfolio_images(master_id);
GRANT SELECT ON public.portfolio_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.portfolio_images TO authenticated;
GRANT ALL ON public.portfolio_images TO service_role;
ALTER TABLE public.portfolio_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "portfolio_public_read" ON public.portfolio_images FOR SELECT USING (true);
CREATE POLICY "portfolio_self_write" ON public.portfolio_images FOR ALL TO authenticated
  USING (auth.uid() = master_id OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (auth.uid() = master_id OR public.has_role(auth.uid(),'admin'));

-- =========================================================
-- reviews
-- =========================================================
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  master_id UUID NOT NULL REFERENCES public.master_profiles(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INT NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (master_id, customer_id),
  CHECK (rating BETWEEN 1 AND 5)
);
CREATE INDEX reviews_master_idx ON public.reviews(master_id);
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reviews_public_read" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "reviews_self_insert" ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = customer_id AND auth.uid() <> master_id);
CREATE POLICY "reviews_self_update" ON public.reviews FOR UPDATE TO authenticated
  USING (auth.uid() = customer_id) WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "reviews_self_delete" ON public.reviews FOR DELETE TO authenticated
  USING (auth.uid() = customer_id OR public.has_role(auth.uid(),'admin'));

-- Aggregate rating trigger
CREATE OR REPLACE FUNCTION public.recalc_master_rating()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  target UUID;
BEGIN
  target := COALESCE(NEW.master_id, OLD.master_id);
  UPDATE public.master_profiles mp
  SET rating_avg = COALESCE((SELECT AVG(rating)::NUMERIC(3,2) FROM public.reviews WHERE master_id = target), 0),
      rating_count = (SELECT COUNT(*) FROM public.reviews WHERE master_id = target)
  WHERE mp.id = target;
  RETURN NULL;
END;
$$;
CREATE TRIGGER reviews_recalc_rating
AFTER INSERT OR UPDATE OR DELETE ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.recalc_master_rating();

-- =========================================================
-- favorites
-- =========================================================
CREATE TABLE public.favorites (
  customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  master_id UUID NOT NULL REFERENCES public.master_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, master_id)
);
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "favorites_self_all" ON public.favorites FOR ALL TO authenticated
  USING (auth.uid() = customer_id) WITH CHECK (auth.uid() = customer_id);
