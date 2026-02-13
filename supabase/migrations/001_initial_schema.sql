-- ============================================================
-- FomeFeed - Database Schema
-- Complete migration with Row Level Security (RLS)
-- ============================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ============================================================
-- ENUM TYPES
-- ============================================================
CREATE TYPE user_role AS ENUM ('customer', 'partner', 'admin', 'collaborator');
CREATE TYPE food_category AS ENUM (
  'lanchonete', 'restaurante', 'pizzaria', 'hamburgueria', 'doceria',
  'padaria', 'cafeteria', 'bar', 'food_truck', 'marmitaria',
  'sorveteria', 'açaiteria', 'sushi', 'churrascaria', 'pastelaria', 'outros'
);
CREATE TYPE subscription_plan AS ENUM ('free', 'bronze', 'silver', 'gold', 'platinum');
CREATE TYPE post_type AS ENUM ('image', 'video', 'carousel');
CREATE TYPE post_status AS ENUM ('draft', 'pending', 'published', 'rejected', 'archived');
CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered', 'cancelled');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'refunded');
CREATE TYPE delivery_type AS ENUM ('delivery', 'pickup');
CREATE TYPE promotion_status AS ENUM ('draft', 'active', 'paused', 'completed', 'cancelled');
CREATE TYPE promotion_objective AS ENUM ('reach', 'engagement', 'orders', 'followers');
CREATE TYPE notification_type AS ENUM ('like', 'comment', 'follow', 'order', 'message', 'promotion', 'system');

-- ============================================================
-- PROFILES TABLE
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'customer',
  phone TEXT CHECK (phone IS NULL OR char_length(phone) BETWEEN 10 AND 20),
  bio TEXT CHECK (bio IS NULL OR char_length(bio) <= 500),
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
  city TEXT,
  state TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Usuário'),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'customer')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- PARTNERS TABLE
-- ============================================================
CREATE TABLE partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  business_name TEXT NOT NULL CHECK (char_length(business_name) BETWEEN 2 AND 100),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_url TEXT,
  cover_url TEXT,
  description TEXT CHECK (description IS NULL OR char_length(description) <= 1000),
  category food_category NOT NULL DEFAULT 'outros',
  subcategories TEXT[] DEFAULT '{}',
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  location_lat DOUBLE PRECISION NOT NULL,
  location_lng DOUBLE PRECISION NOT NULL,
  location GEOGRAPHY(POINT, 4326),
  phone TEXT NOT NULL,
  whatsapp TEXT,
  instagram TEXT,
  website TEXT,
  opening_hours JSONB DEFAULT '{}',
  delivery_available BOOLEAN DEFAULT FALSE,
  delivery_radius_km NUMERIC(5,1) DEFAULT 5.0,
  delivery_fee NUMERIC(8,2) DEFAULT 0,
  min_order_value NUMERIC(8,2) DEFAULT 0,
  avg_prep_time_min INTEGER DEFAULT 30,
  rating NUMERIC(2,1) DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  total_reviews INTEGER DEFAULT 0,
  total_followers INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  is_approved BOOLEAN DEFAULT FALSE,
  subscription_plan subscription_plan DEFAULT 'free',
  ad_credits INTEGER DEFAULT 0 CHECK (ad_credits >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-compute geography point
CREATE OR REPLACE FUNCTION compute_partner_location()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.location := ST_SetSRID(ST_MakePoint(NEW.location_lng, NEW.location_lat), 4326)::geography;
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_partner_location
  BEFORE INSERT OR UPDATE OF location_lat, location_lng ON partners
  FOR EACH ROW
  EXECUTE FUNCTION compute_partner_location();

-- ============================================================
-- POSTS TABLE
-- ============================================================
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  type post_type NOT NULL DEFAULT 'image',
  status post_status NOT NULL DEFAULT 'draft',
  caption TEXT CHECK (caption IS NULL OR char_length(caption) <= 2200),
  media JSONB NOT NULL DEFAULT '[]',
  tags TEXT[] DEFAULT '{}',
  menu_items UUID[] DEFAULT '{}',
  location_tag TEXT,
  likes_count INTEGER DEFAULT 0 CHECK (likes_count >= 0),
  comments_count INTEGER DEFAULT 0 CHECK (comments_count >= 0),
  shares_count INTEGER DEFAULT 0 CHECK (shares_count >= 0),
  views_count INTEGER DEFAULT 0 CHECK (views_count >= 0),
  is_promoted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_posts_partner ON posts(partner_id);
CREATE INDEX idx_posts_status ON posts(status);
CREATE INDEX idx_posts_promoted ON posts(is_promoted) WHERE is_promoted = TRUE;
CREATE INDEX idx_posts_created ON posts(created_at DESC);
CREATE INDEX idx_posts_feed ON posts(status, is_promoted DESC, created_at DESC);

-- ============================================================
-- STORIES TABLE
-- ============================================================
CREATE TABLE stories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  thumbnail_url TEXT,
  caption TEXT CHECK (caption IS NULL OR char_length(caption) <= 500),
  link_url TEXT,
  link_text TEXT,
  views_count INTEGER DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_stories_partner ON stories(partner_id);
CREATE INDEX idx_stories_active ON stories(is_active, expires_at);

-- ============================================================
-- LIKES TABLE
-- ============================================================
CREATE TABLE likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

CREATE INDEX idx_likes_post ON likes(post_id);
CREATE INDEX idx_likes_user ON likes(user_id);

-- Trigger to update likes_count
CREATE OR REPLACE FUNCTION update_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.post_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER on_like_change
  AFTER INSERT OR DELETE ON likes
  FOR EACH ROW
  EXECUTE FUNCTION update_likes_count();

-- ============================================================
-- COMMENTS TABLE
-- ============================================================
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  likes_count INTEGER DEFAULT 0,
  replies_count INTEGER DEFAULT 0,
  is_partner_reply BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_comments_parent ON comments(parent_id);

-- Trigger to update comments_count
CREATE OR REPLACE FUNCTION update_comments_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
    IF NEW.parent_id IS NOT NULL THEN
      UPDATE comments SET replies_count = replies_count + 1 WHERE id = NEW.parent_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = OLD.post_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER on_comment_change
  AFTER INSERT OR DELETE ON comments
  FOR EACH ROW
  EXECUTE FUNCTION update_comments_count();

-- ============================================================
-- FOLLOWS TABLE
-- ============================================================
CREATE TABLE follows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, partner_id)
);

CREATE INDEX idx_follows_user ON follows(user_id);
CREATE INDEX idx_follows_partner ON follows(partner_id);

-- Update followers count
CREATE OR REPLACE FUNCTION update_followers_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE partners SET total_followers = total_followers + 1 WHERE id = NEW.partner_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE partners SET total_followers = GREATEST(total_followers - 1, 0) WHERE id = OLD.partner_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER on_follow_change
  AFTER INSERT OR DELETE ON follows
  FOR EACH ROW
  EXECUTE FUNCTION update_followers_count();

-- ============================================================
-- MENU ITEMS TABLE
-- ============================================================
CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 500),
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  promo_price NUMERIC(10,2) CHECK (promo_price IS NULL OR promo_price >= 0),
  image_url TEXT,
  is_available BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE,
  extras JSONB DEFAULT '[]',
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_partner ON menu_items(partner_id);

-- ============================================================
-- ORDERS TABLE
-- ============================================================
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES profiles(id),
  partner_id UUID NOT NULL REFERENCES partners(id),
  items JSONB NOT NULL DEFAULT '[]',
  subtotal NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
  delivery_fee NUMERIC(8,2) DEFAULT 0,
  discount NUMERIC(8,2) DEFAULT 0,
  total NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  status order_status NOT NULL DEFAULT 'pending',
  delivery_type delivery_type NOT NULL DEFAULT 'delivery',
  delivery_address TEXT,
  delivery_lat DOUBLE PRECISION,
  delivery_lng DOUBLE PRECISION,
  notes TEXT,
  estimated_time_min INTEGER,
  payment_method TEXT NOT NULL DEFAULT 'pix',
  payment_status payment_status NOT NULL DEFAULT 'pending',
  source_post_id UUID REFERENCES posts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_partner ON orders(partner_id);
CREATE INDEX idx_orders_status ON orders(status);

-- Auto-generate order number
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.order_number := 'FF-' || TO_CHAR(NOW(), 'YYMMDD') || '-' || 
    LPAD(FLOOR(RANDOM() * 9999 + 1)::TEXT, 4, '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_order_number
  BEFORE INSERT ON orders
  FOR EACH ROW
  WHEN (NEW.order_number IS NULL)
  EXECUTE FUNCTION generate_order_number();

-- ============================================================
-- CHAT ROOMS TABLE
-- ============================================================
CREATE TABLE chat_rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID NOT NULL REFERENCES profiles(id),
  partner_id UUID NOT NULL REFERENCES partners(id),
  last_message TEXT,
  last_message_at TIMESTAMPTZ,
  unread_customer INTEGER DEFAULT 0,
  unread_partner INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(customer_id, partner_id)
);

CREATE INDEX idx_chatrooms_customer ON chat_rooms(customer_id);
CREATE INDEX idx_chatrooms_partner ON chat_rooms(partner_id);

-- ============================================================
-- CHAT MESSAGES TABLE
-- ============================================================
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id),
  sender_role TEXT NOT NULL CHECK (sender_role IN ('customer', 'partner')),
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  media_url TEXT,
  media_type TEXT CHECK (media_type IS NULL OR media_type IN ('image', 'video')),
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chatmsg_room ON chat_messages(room_id, created_at);

-- Update chat room on new message
CREATE OR REPLACE FUNCTION update_chat_room()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE chat_rooms 
  SET last_message = NEW.content,
      last_message_at = NEW.created_at,
      unread_customer = CASE WHEN NEW.sender_role = 'partner' THEN unread_customer + 1 ELSE unread_customer END,
      unread_partner = CASE WHEN NEW.sender_role = 'customer' THEN unread_partner + 1 ELSE unread_partner END
  WHERE id = NEW.room_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_new_message
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_chat_room();

-- ============================================================
-- POST PROMOTIONS TABLE
-- ============================================================
CREATE TABLE post_promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  partner_id UUID NOT NULL REFERENCES partners(id),
  objective promotion_objective NOT NULL DEFAULT 'reach',
  budget_total NUMERIC(10,2) NOT NULL CHECK (budget_total > 0),
  budget_spent NUMERIC(10,2) DEFAULT 0,
  daily_budget NUMERIC(10,2) NOT NULL CHECK (daily_budget > 0),
  target_audience JSONB NOT NULL DEFAULT '{"radius_km": 10}',
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  status promotion_status NOT NULL DEFAULT 'draft',
  impressions INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  conversions INTEGER DEFAULT 0,
  ctr NUMERIC(5,2) DEFAULT 0,
  cpc NUMERIC(8,2) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_promotions_partner ON post_promotions(partner_id);
CREATE INDEX idx_promotions_status ON post_promotions(status);
CREATE INDEX idx_promotions_active ON post_promotions(status, start_date, end_date) WHERE status = 'active';

-- ============================================================
-- AD PACKAGES TABLE
-- ============================================================
CREATE TABLE ad_packages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  credits INTEGER NOT NULL CHECK (credits > 0),
  price NUMERIC(10,2) NOT NULL CHECK (price > 0),
  bonus_credits INTEGER DEFAULT 0,
  is_popular BOOLEAN DEFAULT FALSE,
  features TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default packages
INSERT INTO ad_packages (name, slug, description, credits, price, bonus_credits, is_popular, features) VALUES
  ('Bronze', 'bronze', 'Ideal para começar', 100, 29.90, 0, FALSE, ARRAY['Alcance básico', 'Relatório simples']),
  ('Prata', 'silver', 'Mais visibilidade', 300, 79.90, 30, TRUE, ARRAY['Alcance médio', 'Relatório completo', 'Suporte prioritário']),
  ('Ouro', 'gold', 'Para crescer rápido', 700, 149.90, 100, FALSE, ARRAY['Alcance amplo', 'Analytics avançado', 'Suporte VIP', 'Selo destaque']),
  ('Platina', 'platinum', 'Máxima performance', 1500, 279.90, 300, FALSE, ARRAY['Alcance máximo', 'Analytics completo', 'Suporte dedicado', 'Selo premium', 'Posição privilegiada']);

-- ============================================================
-- NOTIFICATIONS TABLE
-- ============================================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- ============================================================
-- STORY VIEWS TABLE (for tracking)
-- ============================================================
CREATE TABLE story_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  story_id UUID NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(story_id, user_id)
);

-- ============================================================
-- REPORTS TABLE (content moderation)
-- ============================================================
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID NOT NULL REFERENCES profiles(id),
  reported_post_id UUID REFERENCES posts(id),
  reported_comment_id UUID REFERENCES comments(id),
  reported_partner_id UUID REFERENCES partners(id),
  reason TEXT NOT NULL CHECK (char_length(reason) BETWEEN 5 AND 500),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'action_taken', 'dismissed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Helper function to check admin role
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role IN ('admin', 'collaborator')
  );
END;
$$;

-- Helper function to check partner ownership
CREATE OR REPLACE FUNCTION is_partner_owner(p_partner_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM partners 
    WHERE id = p_partner_id 
    AND user_id = auth.uid()
  );
END;
$$;

-- PROFILES POLICIES
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (TRUE);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "Admins can update any profile" ON profiles FOR UPDATE USING (is_admin());

-- PARTNERS POLICIES
CREATE POLICY "Anyone can view approved partners" ON partners FOR SELECT USING (is_approved = TRUE OR user_id = auth.uid() OR is_admin());
CREATE POLICY "Partners can insert own" ON partners FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Partners can update own" ON partners FOR UPDATE USING (user_id = auth.uid() OR is_admin());
CREATE POLICY "Admins can delete" ON partners FOR DELETE USING (is_admin());

-- POSTS POLICIES
CREATE POLICY "Anyone can view published posts" ON posts FOR SELECT USING (status = 'published' OR is_partner_owner(partner_id) OR is_admin());
CREATE POLICY "Partners can create posts" ON posts FOR INSERT WITH CHECK (is_partner_owner(partner_id));
CREATE POLICY "Partners can update own posts" ON posts FOR UPDATE USING (is_partner_owner(partner_id) OR is_admin());
CREATE POLICY "Partners can delete own posts" ON posts FOR DELETE USING (is_partner_owner(partner_id) OR is_admin());

-- STORIES POLICIES
CREATE POLICY "Anyone can view active stories" ON stories FOR SELECT USING (is_active = TRUE OR is_partner_owner(partner_id) OR is_admin());
CREATE POLICY "Partners can create stories" ON stories FOR INSERT WITH CHECK (is_partner_owner(partner_id));
CREATE POLICY "Partners can update own stories" ON stories FOR UPDATE USING (is_partner_owner(partner_id));
CREATE POLICY "Partners can delete own stories" ON stories FOR DELETE USING (is_partner_owner(partner_id));

-- LIKES POLICIES
CREATE POLICY "Anyone can view likes" ON likes FOR SELECT USING (TRUE);
CREATE POLICY "Auth users can like" ON likes FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can unlike own" ON likes FOR DELETE USING (user_id = auth.uid());

-- COMMENTS POLICIES
CREATE POLICY "Anyone can view comments" ON comments FOR SELECT USING (TRUE);
CREATE POLICY "Auth users can comment" ON comments FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own comments" ON comments FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Users/admins can delete comments" ON comments FOR DELETE USING (user_id = auth.uid() OR is_admin());

-- FOLLOWS POLICIES
CREATE POLICY "Anyone can view follows" ON follows FOR SELECT USING (TRUE);
CREATE POLICY "Auth users can follow" ON follows FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can unfollow" ON follows FOR DELETE USING (user_id = auth.uid());

-- MENU ITEMS POLICIES
CREATE POLICY "Anyone can view available menu items" ON menu_items FOR SELECT USING (TRUE);
CREATE POLICY "Partners can manage menu" ON menu_items FOR INSERT WITH CHECK (is_partner_owner(partner_id));
CREATE POLICY "Partners can update menu" ON menu_items FOR UPDATE USING (is_partner_owner(partner_id));
CREATE POLICY "Partners can delete menu items" ON menu_items FOR DELETE USING (is_partner_owner(partner_id));

-- ORDERS POLICIES
CREATE POLICY "Customers see own orders" ON orders FOR SELECT USING (customer_id = auth.uid() OR is_partner_owner(partner_id) OR is_admin());
CREATE POLICY "Auth users can create orders" ON orders FOR INSERT WITH CHECK (customer_id = auth.uid());
CREATE POLICY "Partners/admins can update orders" ON orders FOR UPDATE USING (is_partner_owner(partner_id) OR is_admin());

-- CHAT ROOMS POLICIES
CREATE POLICY "Participants can view rooms" ON chat_rooms FOR SELECT USING (customer_id = auth.uid() OR is_partner_owner(partner_id));
CREATE POLICY "Users can create chat rooms" ON chat_rooms FOR INSERT WITH CHECK (customer_id = auth.uid());

-- CHAT MESSAGES POLICIES
CREATE POLICY "Participants can view messages" ON chat_messages FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM chat_rooms 
    WHERE id = chat_messages.room_id 
    AND (customer_id = auth.uid() OR is_partner_owner(partner_id))
  )
);
CREATE POLICY "Participants can send messages" ON chat_messages FOR INSERT WITH CHECK (sender_id = auth.uid());

-- PROMOTIONS POLICIES
CREATE POLICY "Partners can view own promotions" ON post_promotions FOR SELECT USING (is_partner_owner(partner_id) OR is_admin());
CREATE POLICY "Partners can create promotions" ON post_promotions FOR INSERT WITH CHECK (is_partner_owner(partner_id));
CREATE POLICY "Partners can update promotions" ON post_promotions FOR UPDATE USING (is_partner_owner(partner_id) OR is_admin());

-- AD PACKAGES POLICIES
CREATE POLICY "Anyone can view active packages" ON ad_packages FOR SELECT USING (is_active = TRUE OR is_admin());
CREATE POLICY "Admins can manage packages" ON ad_packages FOR ALL USING (is_admin());

-- NOTIFICATIONS POLICIES
CREATE POLICY "Users see own notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "System can create notifications" ON notifications FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());

-- STORY VIEWS POLICIES
CREATE POLICY "Anyone can insert story views" ON story_views FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Partners can view story analytics" ON story_views FOR SELECT USING (
  EXISTS (SELECT 1 FROM stories WHERE id = story_views.story_id AND is_partner_owner(partner_id))
  OR is_admin()
);

-- REPORTS POLICIES
CREATE POLICY "Users can create reports" ON reports FOR INSERT WITH CHECK (reporter_id = auth.uid());
CREATE POLICY "Admins can view reports" ON reports FOR SELECT USING (is_admin());
CREATE POLICY "Admins can update reports" ON reports FOR UPDATE USING (is_admin());

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================
-- Run these in the Supabase Dashboard > Storage

-- CREATE BUCKET avatars (public)
-- CREATE BUCKET logos (public)
-- CREATE BUCKET covers (public)
-- CREATE BUCKET posts (public)
-- CREATE BUCKET stories (public)
-- CREATE BUCKET chat-media (authenticated)
-- CREATE BUCKET menu-images (public)

-- ============================================================
-- REALTIME SUBSCRIPTIONS
-- ============================================================
-- Enable realtime for necessary tables
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ============================================================
-- UPDATED_AT TRIGGER (reusable)
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_updated_at_profiles BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at_partners BEFORE UPDATE ON partners FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at_posts BEFORE UPDATE ON posts FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at_orders BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
