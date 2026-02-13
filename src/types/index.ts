// ============================================================
// FomeFeed - Type Definitions
// ============================================================

// --- Auth & Users ---
export type UserRole = 'customer' | 'partner' | 'admin' | 'collaborator';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: UserRole;
  phone?: string;
  bio?: string;
  location_lat?: number;
  location_lng?: number;
  city?: string;
  state?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// --- Partner / Commerce ---
export interface PartnerProfile {
  id: string;
  user_id: string;
  business_name: string;
  slug: string;
  logo_url?: string;
  cover_url?: string;
  description?: string;
  category: FoodCategory;
  subcategories: string[];
  address: string;
  city: string;
  state: string;
  zip_code: string;
  location_lat: number;
  location_lng: number;
  phone: string;
  whatsapp?: string;
  instagram?: string;
  website?: string;
  opening_hours: OpeningHours;
  delivery_available: boolean;
  delivery_radius_km?: number;
  delivery_fee?: number;
  min_order_value?: number;
  avg_prep_time_min?: number;
  rating: number;
  total_reviews: number;
  total_followers: number;
  is_verified: boolean;
  is_active: boolean;
  is_approved: boolean;
  subscription_plan: SubscriptionPlan;
  ad_credits: number;
  created_at: string;
  updated_at: string;
}

export type FoodCategory =
  | 'lanchonete'
  | 'restaurante'
  | 'pizzaria'
  | 'hamburgueria'
  | 'doceria'
  | 'padaria'
  | 'cafeteria'
  | 'bar'
  | 'food_truck'
  | 'marmitaria'
  | 'sorveteria'
  | 'açaiteria'
  | 'sushi'
  | 'churrascaria'
  | 'pastelaria'
  | 'outros';

export type SubscriptionPlan = 'free' | 'bronze' | 'silver' | 'gold' | 'platinum';

export interface OpeningHours {
  [key: string]: { open: string; close: string; closed: boolean };
}

// --- Posts / Feed ---
export type PostType = 'image' | 'video' | 'carousel';
export type PostStatus = 'draft' | 'pending' | 'published' | 'rejected' | 'archived';

export interface Post {
  id: string;
  partner_id: string;
  partner?: PartnerProfile;
  type: PostType;
  status: PostStatus;
  caption?: string;
  media: MediaItem[];
  tags: string[];
  menu_items?: string[];
  location_tag?: string;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  views_count: number;
  is_promoted: boolean;
  promotion?: PostPromotion;
  created_at: string;
  updated_at: string;
}

export interface MediaItem {
  id: string;
  url: string;
  type: 'image' | 'video';
  thumbnail_url?: string;
  width?: number;
  height?: number;
  duration_sec?: number;
  order: number;
}

// --- Stories ---
export interface Story {
  id: string;
  partner_id: string;
  partner?: PartnerProfile;
  media_url: string;
  media_type: 'image' | 'video';
  thumbnail_url?: string;
  caption?: string;
  link_url?: string;
  link_text?: string;
  views_count: number;
  expires_at: string;
  is_active: boolean;
  created_at: string;
}

export interface StoryGroup {
  partner: PartnerProfile;
  stories: Story[];
  has_unseen: boolean;
}

// --- Comments ---
export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  user?: UserProfile;
  parent_id?: string;
  content: string;
  likes_count: number;
  replies_count: number;
  replies?: Comment[];
  is_partner_reply: boolean;
  created_at: string;
}

// --- Likes ---
export interface Like {
  id: string;
  post_id: string;
  user_id: string;
  created_at: string;
}

// --- Follows ---
export interface Follow {
  id: string;
  user_id: string;
  partner_id: string;
  created_at: string;
}

// --- Orders ---
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'delivering'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  customer?: UserProfile;
  partner_id: string;
  partner?: PartnerProfile;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  status: OrderStatus;
  delivery_type: 'delivery' | 'pickup';
  delivery_address?: string;
  delivery_lat?: number;
  delivery_lng?: number;
  notes?: string;
  estimated_time_min?: number;
  payment_method: string;
  payment_status: 'pending' | 'paid' | 'refunded';
  source_post_id?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  menu_item_id: string;
  name: string;
  description?: string;
  price: number;
  quantity: number;
  notes?: string;
  extras?: OrderExtra[];
}

export interface OrderExtra {
  name: string;
  price: number;
}

// --- Menu ---
export interface MenuItem {
  id: string;
  partner_id: string;
  category_name: string;
  name: string;
  description?: string;
  price: number;
  promo_price?: number;
  image_url?: string;
  is_available: boolean;
  is_featured: boolean;
  extras?: MenuExtra[];
  order_index: number;
  created_at: string;
}

export interface MenuExtra {
  id: string;
  name: string;
  price: number;
  is_required: boolean;
}

// --- Chat ---
export interface ChatRoom {
  id: string;
  customer_id: string;
  partner_id: string;
  customer?: UserProfile;
  partner?: PartnerProfile;
  last_message?: string;
  last_message_at?: string;
  unread_customer: number;
  unread_partner: number;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  sender_role: 'customer' | 'partner';
  content: string;
  media_url?: string;
  media_type?: 'image' | 'video';
  is_read: boolean;
  created_at: string;
}

// --- Ads / Promotions ---
export type PromotionStatus = 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';
export type PromotionObjective = 'reach' | 'engagement' | 'orders' | 'followers';

export interface PostPromotion {
  id: string;
  post_id: string;
  partner_id: string;
  objective: PromotionObjective;
  budget_total: number;
  budget_spent: number;
  daily_budget: number;
  target_audience: TargetAudience;
  start_date: string;
  end_date: string;
  status: PromotionStatus;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  cpc: number;
  created_at: string;
}

export interface TargetAudience {
  age_min?: number;
  age_max?: number;
  gender?: 'all' | 'male' | 'female';
  radius_km: number;
  interests?: string[];
  cities?: string[];
}

// --- Admin ---
export interface AdminDashboard {
  total_users: number;
  total_partners: number;
  total_posts: number;
  total_orders: number;
  total_revenue: number;
  active_promotions: number;
  pending_approvals: number;
  users_growth: GrowthData[];
  orders_growth: GrowthData[];
  revenue_growth: GrowthData[];
}

export interface GrowthData {
  date: string;
  value: number;
}

// --- Notifications ---
export type NotificationType =
  | 'like'
  | 'comment'
  | 'follow'
  | 'order'
  | 'message'
  | 'promotion'
  | 'system';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

// --- Reports ---
export interface PartnerAnalytics {
  period: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  followers_gained: number;
  orders: number;
  revenue: number;
  avg_order_value: number;
  engagement_rate: number;
  top_posts: Post[];
}

// --- Ad Packages ---
export interface AdPackage {
  id: string;
  name: string;
  slug: string;
  description: string;
  credits: number;
  price: number;
  bonus_credits: number;
  is_popular: boolean;
  features: string[];
}
