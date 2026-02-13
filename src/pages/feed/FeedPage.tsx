import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import {
  Heart, MessageCircle, Share2, ShoppingBag, Bookmark, Volume2, VolumeX,
  MapPin, Clock, Star, ChevronRight, MoreHorizontal, Flame, Send, X,
  BadgeCheck
} from 'lucide-react';
import { useFeed, useLike, usePartnerStories, useComments } from '@/hooks/useData';
import { useAuth } from '@/contexts/AuthContext';
import { sanitizeText, validateComment, checkRateLimit } from '@/utils/security';
import type { Post } from '@/types';

// ============================================================
// Feed Item Component (Full-screen card)
// ============================================================
function FeedItem({
  post,
  isActive,
  onSwipeRight,
  onOpenComments,
  onOpenOrder,
}: {
  post: Post;
  isActive: boolean;
  onSwipeRight: (partnerId: string) => void;
  onOpenComments: (postId: string) => void;
  onOpenOrder: (post: Post) => void;
}) {
  const { user } = useAuth();
  const { liked, count: likeCount, toggleLike } = useLike(post.id);
  const [muted, setMuted] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const x = useMotionValue(0);
  const storyIndicatorOpacity = useTransform(x, [-100, -50, 0], [1, 0.5, 0]);

  // Auto-play/pause video based on visibility
  useEffect(() => {
    if (!videoRef.current) return;
    if (isActive) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [isActive]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.x < -80 && info.velocity.x < -200) {
      onSwipeRight(post.partner_id);
    }
  };

  const handleDoubleTap = () => {
    if (!liked) toggleLike();
  };

  const partner = post.partner;
  const mainMedia = post.media?.[0];

  return (
    <motion.div
      className="feed-item"
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.2}
      onDragEnd={handleDragEnd}
      style={{ x }}
      onDoubleClick={handleDoubleTap}
    >
      {/* Background media */}
      <div className="absolute inset-0 bg-dark-950">
        {mainMedia?.type === 'video' ? (
          <video
            ref={videoRef}
            src={mainMedia.url}
            className="w-full h-full object-cover"
            loop
            muted={muted}
            playsInline
            preload="metadata"
            poster={mainMedia.thumbnail_url}
          />
        ) : (
          <img
            src={mainMedia?.url || '/placeholder-food.jpg'}
            alt={post.caption || 'Publicação'}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        )}
      </div>

      {/* Gradient overlays */}
      <div className="absolute inset-0 gradient-dark pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-32 gradient-dark-top pointer-events-none" />

      {/* Swipe indicator */}
      <motion.div
        style={{ opacity: storyIndicatorOpacity }}
        className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 pointer-events-none"
      >
        <ChevronRight className="w-5 h-5 text-white/60" />
        <span className="text-[10px] text-white/40 font-medium">Stories</span>
      </motion.div>

      {/* Top bar */}
      <div className="absolute top-0 inset-x-0 safe-top px-4 pt-4 flex items-center justify-between z-10">
        {/* Promoted badge */}
        {post.is_promoted && (
          <div className="badge bg-brand-500/20 text-brand-300 backdrop-blur-md">
            <Flame className="w-3 h-3" />
            <span>Promovido</span>
          </div>
        )}
        <div className="flex-1" />
        {/* Mute toggle for video */}
        {mainMedia?.type === 'video' && (
          <button
            onClick={() => setMuted(!muted)}
            className="w-9 h-9 rounded-full glass flex items-center justify-center"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Right sidebar - Actions */}
      <div className="absolute right-3 bottom-[200px] flex flex-col items-center gap-5 z-10">
        {/* Partner avatar */}
        <button className="relative mb-2">
          <div className="story-ring">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-dark-800">
              {partner?.logo_url ? (
                <img src={partner.logo_url} alt={partner.business_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full gradient-brand flex items-center justify-center text-white font-bold text-lg">
                  {partner?.business_name?.[0] || 'F'}
                </div>
              )}
            </div>
          </div>
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full gradient-brand flex items-center justify-center">
            <span className="text-[10px] font-bold">+</span>
          </div>
        </button>

        {/* Like */}
        <button onClick={toggleLike} className="flex flex-col items-center gap-1">
          <div className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
            liked ? 'bg-red-500/20' : 'glass'
          }`}>
            <Heart
              className={`w-6 h-6 transition-all ${liked ? 'text-red-500 fill-red-500 scale-110' : 'text-white'}`}
            />
          </div>
          <span className="text-xs text-white/70 font-medium">{likeCount}</span>
        </button>

        {/* Comment */}
        <button onClick={() => onOpenComments(post.id)} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full glass flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-xs text-white/70 font-medium">{post.comments_count}</span>
        </button>

        {/* Share */}
        <button className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full glass flex items-center justify-center">
            <Share2 className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs text-white/70 font-medium">{post.shares_count}</span>
        </button>

        {/* Order */}
        <button onClick={() => onOpenOrder(post)} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full gradient-brand flex items-center justify-center shadow-lg shadow-brand-500/30 animate-pulse-glow">
            <ShoppingBag className="w-5 h-5 text-white" />
          </div>
          <span className="text-xs text-brand-300 font-semibold">Pedir</span>
        </button>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-0 inset-x-0 safe-bottom px-4 pb-6 z-10">
        {/* Partner info */}
        <div className="flex items-center gap-2 mb-3">
          <span className="font-display font-semibold text-white text-base">
            {partner?.business_name || 'Comércio'}
          </span>
          {partner?.is_verified && (
            <BadgeCheck className="w-4 h-4 text-brand-400" />
          )}
          <span className="text-white/30">•</span>
          <span className="text-xs text-white/40">{partner?.category}</span>
        </div>

        {/* Caption */}
        {post.caption && (
          <div className="mb-3">
            <p className={`text-sm text-white/80 leading-relaxed ${!showMore ? 'line-clamp-2' : ''}`}>
              {post.caption}
            </p>
            {post.caption.length > 100 && (
              <button
                onClick={() => setShowMore(!showMore)}
                className="text-xs text-white/40 mt-1 hover:text-white/60"
              >
                {showMore ? 'ver menos' : 'ver mais'}
              </button>
            )}
          </div>
        )}

        {/* Tags */}
        {post.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.tags.slice(0, 4).map((tag, i) => (
              <span key={i} className="text-xs text-brand-300/70 font-medium">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Meta info */}
        <div className="flex items-center gap-4 text-xs text-white/30">
          {partner?.rating && (
            <span className="flex items-center gap-1">
              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              {partner.rating.toFixed(1)}
            </span>
          )}
          {post.location_tag && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {post.location_tag}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatTimeAgo(post.created_at)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// Comments Sheet
// ============================================================
function CommentsSheet({
  postId,
  onClose,
}: {
  postId: string;
  onClose: () => void;
}) {
  const { comments, loading, addComment } = useComments(postId);
  const [newComment, setNewComment] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async () => {
    const cleaned = sanitizeText(newComment);
    const validation = validateComment(cleaned);
    if (validation) return;

    if (!checkRateLimit('comment', 10, 60000)) return;

    setSending(true);
    try {
      await addComment(cleaned);
      setNewComment('');
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      className="absolute bottom-0 inset-x-0 h-[65vh] glass rounded-t-3xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
        <h3 className="font-display font-semibold text-lg">
          Comentários
          <span className="text-white/30 text-sm font-normal ml-2">{comments.length}</span>
        </h3>
        <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Comments list */}
      <div className="flex-1 overflow-y-auto px-5 py-3 space-y-4 no-scrollbar">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3">
                <div className="skeleton w-9 h-9 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton w-24 h-3 rounded" />
                  <div className="skeleton w-full h-4 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-12">
            <MessageCircle className="w-12 h-12 text-white/10 mx-auto mb-3" />
            <p className="text-white/30 text-sm">Nenhum comentário ainda</p>
            <p className="text-white/20 text-xs mt-1">Seja o primeiro a comentar!</p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex gap-3">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-dark-700 shrink-0">
                {comment.user?.avatar_url ? (
                  <img src={comment.user.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/40">
                    {comment.user?.full_name?.[0] || '?'}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white/70">
                    {comment.user?.full_name || 'Anônimo'}
                  </span>
                  {comment.is_partner_reply && (
                    <span className="badge-brand text-[10px] py-0.5 px-1.5">Loja</span>
                  )}
                  <span className="text-[10px] text-white/20">
                    {formatTimeAgo(comment.created_at)}
                  </span>
                </div>
                <p className="text-sm text-white/60 mt-0.5 break-words">{comment.content}</p>
                <div className="flex items-center gap-4 mt-1.5">
                  <button className="text-[10px] text-white/30 hover:text-white/50 font-medium">
                    Curtir
                  </button>
                  <button className="text-[10px] text-white/30 hover:text-white/50 font-medium">
                    Responder
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-white/5 safe-bottom">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Adicionar comentário..."
            className="flex-1 bg-dark-800/50 border border-white/5 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-brand-500/30"
            maxLength={500}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          />
          <button
            onClick={handleSubmit}
            disabled={!newComment.trim() || sending}
            className="w-10 h-10 rounded-full gradient-brand flex items-center justify-center disabled:opacity-30 transition-opacity"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================
// Main Feed Page
// ============================================================
export default function FeedPage() {
  const { posts, loading, loadMore } = useFeed();
  const [activeIndex, setActiveIndex] = useState(0);
  const [showComments, setShowComments] = useState<string | null>(null);
  const [showStories, setShowStories] = useState<string | null>(null);
  const [showOrder, setShowOrder] = useState<Post | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Handle scroll snap to detect active item
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    const scrollTop = containerRef.current.scrollTop;
    const height = containerRef.current.clientHeight;
    const index = Math.round(scrollTop / height);
    setActiveIndex(index);

    // Load more when near end
    if (index >= posts.length - 3) {
      loadMore();
    }
  }, [posts.length, loadMore]);

  if (loading && posts.length === 0) {
    return (
      <div className="h-screen bg-dark-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl gradient-brand flex items-center justify-center mx-auto mb-4 animate-pulse-glow">
            <Flame className="w-9 h-9 text-white" />
          </div>
          <p className="text-white/30 text-sm font-body">Carregando sabores...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-dark-950 relative">
      {/* Feed scroll container */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="feed-container overflow-y-scroll"
      >
        {posts.map((post, index) => (
          <FeedItem
            key={post.id}
            post={post}
            isActive={index === activeIndex}
            onSwipeRight={(partnerId) => setShowStories(partnerId)}
            onOpenComments={(postId) => setShowComments(postId)}
            onOpenOrder={(p) => setShowOrder(p)}
          />
        ))}
      </div>

      {/* Bottom navigation */}
      <div className="absolute bottom-0 inset-x-0 safe-bottom z-40">
        <div className="glass border-t border-white/5 px-6 py-2">
          <div className="flex items-center justify-around">
            <NavItem icon={<Flame className="w-6 h-6" />} label="Feed" active />
            <NavItem icon={<MessageCircle className="w-6 h-6" />} label="Chat" />
            <NavItem icon={<ShoppingBag className="w-6 h-6" />} label="Pedidos" />
            <NavItem icon={<Bookmark className="w-6 h-6" />} label="Salvos" />
          </div>
        </div>
      </div>

      {/* Comments overlay */}
      <AnimatePresence>
        {showComments && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowComments(null)}
              className="absolute inset-0 bg-black/50 z-40"
            />
            <CommentsSheet postId={showComments} onClose={() => setShowComments(null)} />
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// Nav item
function NavItem({ icon, label, active = false }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return (
    <button className={`flex flex-col items-center gap-0.5 py-1 px-3 ${active ? 'text-brand-400' : 'text-white/30'}`}>
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

// Helpers
function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `${diffMin}min`;
  if (diffHour < 24) return `${diffHour}h`;
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}
